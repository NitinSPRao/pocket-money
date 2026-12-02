use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};

#[derive(Clone)]
pub struct PlaidClient {
    pub client_id: String,
    pub secret: String,
    pub base_url: String,
    client: reqwest::Client,
}

#[derive(Serialize)]
struct PlaidRequest<T: Serialize> {
    client_id: String,
    secret: String,
    #[serde(flatten)]
    body: T,
}

#[derive(Deserialize)]
pub struct LinkTokenResponse {
    pub link_token: String,
}

#[derive(Deserialize)]
pub struct ExchangeTokenResponse {
    pub access_token: String,
    pub item_id: String,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct AccountBalances {
    pub current: Option<f64>,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct PlaidAccount {
    pub account_id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub account_type: String,
    pub subtype: Option<String>,
    pub mask: Option<String>,
    pub balances: Option<AccountBalances>,
}

#[derive(Deserialize)]
struct AccountsResponse {
    accounts: Vec<PlaidAccount>,
}

#[derive(Deserialize)]
pub struct InstitutionResponse {
    pub institution: Institution,
}

#[derive(Deserialize)]
pub struct Institution {
    pub name: String,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct PlaidTransaction {
    pub transaction_id: String,
    pub account_id: String,
    pub amount: f64,
    pub date: String,
    pub name: String,
    pub personal_finance_category: Option<PersonalFinanceCategory>,
    pub category: Option<Vec<String>>,
    pub pending: bool,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct PersonalFinanceCategory {
    pub primary: String,
}

#[derive(Deserialize)]
pub struct RemovedTransaction {
    pub transaction_id: String,
}

#[derive(Deserialize)]
pub struct TransactionsSyncPage {
    pub added: Vec<PlaidTransaction>,
    pub modified: Vec<PlaidTransaction>,
    pub removed: Vec<RemovedTransaction>,
    pub next_cursor: String,
    pub has_more: bool,
}

#[derive(Deserialize)]
struct ItemResponse {
    pub item: ItemDetail,
}

#[derive(Deserialize)]
struct ItemDetail {
    pub institution_id: Option<String>,
}

impl PlaidClient {
    pub fn new(client_id: String, secret: String, env: &str) -> Self {
        let base_url = match env {
            "production" => "https://production.plaid.com",
            "development" => "https://development.plaid.com",
            _ => "https://sandbox.plaid.com",
        }
        .to_string();

        PlaidClient {
            client_id,
            secret,
            base_url,
            client: reqwest::Client::new(),
        }
    }

    fn req<T: Serialize>(&self, body: T) -> PlaidRequest<T> {
        PlaidRequest {
            client_id: self.client_id.clone(),
            secret: self.secret.clone(),
            body,
        }
    }

    pub async fn create_link_token(&self) -> Result<LinkTokenResponse> {
        #[derive(Serialize)]
        struct Body {
            user: User,
            client_name: String,
            products: Vec<String>,
            country_codes: Vec<String>,
            language: String,
        }
        #[derive(Serialize)]
        struct User {
            client_user_id: String,
        }

        let body = Body {
            user: User { client_user_id: "pocket-money-user".into() },
            client_name: "Pocket Money".into(),
            products: vec!["transactions".into()],
            country_codes: vec!["US".into()],
            language: "en".into(),
        };

        let res = self.client
            .post(format!("{}/link/token/create", self.base_url))
            .json(&self.req(body))
            .send()
            .await
            .context("Plaid link/token/create request failed")?;

        res.json::<LinkTokenResponse>().await.context("Failed to parse link token response")
    }

    pub async fn exchange_public_token(&self, public_token: &str) -> Result<ExchangeTokenResponse> {
        #[derive(Serialize)]
        struct Body<'a> {
            public_token: &'a str,
        }

        let res = self.client
            .post(format!("{}/item/public_token/exchange", self.base_url))
            .json(&self.req(Body { public_token }))
            .send()
            .await
            .context("Plaid token exchange request failed")?;

        res.json::<ExchangeTokenResponse>().await.context("Failed to parse exchange response")
    }

    pub async fn get_accounts(&self, access_token: &str) -> Result<Vec<PlaidAccount>> {
        #[derive(Serialize)]
        struct Body<'a> {
            access_token: &'a str,
        }

        let res = self.client
            .post(format!("{}/accounts/get", self.base_url))
            .json(&self.req(Body { access_token }))
            .send()
            .await
            .context("Plaid accounts/get request failed")?;

        let parsed = res.json::<AccountsResponse>().await.context("Failed to parse accounts response")?;
        Ok(parsed.accounts)
    }

    pub async fn transactions_sync(
        &self,
        access_token: &str,
        cursor: Option<&str>,
    ) -> Result<(Vec<PlaidTransaction>, Vec<PlaidTransaction>, Vec<RemovedTransaction>, String)> {
        #[derive(Serialize)]
        struct Body<'a> {
            access_token: &'a str,
            #[serde(skip_serializing_if = "Option::is_none")]
            cursor: Option<&'a str>,
        }

        let mut all_added: Vec<PlaidTransaction> = Vec::new();
        let mut all_modified: Vec<PlaidTransaction> = Vec::new();
        let mut all_removed: Vec<RemovedTransaction> = Vec::new();
        let mut next_cursor = cursor.unwrap_or("").to_string();
        let mut has_more = true;

        while has_more {
            let body = Body {
                access_token,
                cursor: if next_cursor.is_empty() { None } else { Some(&next_cursor) },
            };

            let resp = self.client
                .post(format!("{}/transactions/sync", self.base_url))
                .json(&self.req(body))
                .send()
                .await
                .context("Plaid transactions/sync request failed")?;

            let status = resp.status();
            let text = resp.text().await.context("Failed to read transactions/sync body")?;
            tracing::debug!("transactions/sync status={} body={}", status, text);

            let page = serde_json::from_str::<TransactionsSyncPage>(&text)
                .with_context(|| format!("Failed to parse transactions/sync response: {}", text))?;

            has_more = page.has_more;
            next_cursor = page.next_cursor;
            all_added.extend(page.added);
            all_modified.extend(page.modified);
            all_removed.extend(page.removed);
        }

        Ok((all_added, all_modified, all_removed, next_cursor))
    }

    pub async fn transactions_refresh(&self, access_token: &str) -> Result<()> {
        #[derive(Serialize)]
        struct Body<'a> { access_token: &'a str }

        let resp = self.client
            .post(format!("{}/transactions/refresh", self.base_url))
            .json(&self.req(Body { access_token }))
            .send()
            .await
            .context("Plaid transactions/refresh request failed")?;

        if !resp.status().is_success() {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            tracing::warn!("transactions/refresh returned {}: {}", status, body);
        }

        Ok(())
    }

    pub async fn get_institution_name(&self, access_token: &str) -> Result<String> {
        #[derive(Serialize)]
        struct ItemBody<'a> { access_token: &'a str }
        #[derive(Serialize)]
        struct InstitutionBody<'a> {
            institution_id: &'a str,
            country_codes: Vec<&'a str>,
        }

        let item_res = self.client
            .post(format!("{}/item/get", self.base_url))
            .json(&self.req(ItemBody { access_token }))
            .send()
            .await?
            .json::<ItemResponse>()
            .await?;

        let institution_id = item_res.item.institution_id
            .unwrap_or_else(|| "unknown".into());

        if institution_id == "unknown" {
            return Ok("Unknown Institution".into());
        }

        let inst_res = self.client
            .post(format!("{}/institutions/get_by_id", self.base_url))
            .json(&self.req(InstitutionBody {
                institution_id: &institution_id,
                country_codes: vec!["US"],
            }))
            .send()
            .await?
            .json::<InstitutionResponse>()
            .await?;

        Ok(inst_res.institution.name)
    }
}
