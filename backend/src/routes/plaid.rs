use axum::{extract::State, http::StatusCode, response::Json};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::{error::AppResult, plaid::PlaidAccount, state::AppState};

pub async fn create_link_token(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let token = state.plaid.create_link_token().await.map_err(|e| {
        crate::error::AppError::BadGateway(e.to_string())
    })?;
    Ok((StatusCode::OK, Json(json!({ "link_token": token.link_token }))))
}

#[derive(Deserialize)]
pub struct ExchangeRequest {
    public_token: Option<String>,
}

#[derive(Serialize)]
pub struct ExchangeResponse {
    item_id: String,
    accounts: Vec<AccountResponse>,
}

#[derive(Serialize)]
pub struct AccountResponse {
    account_id: String,
    name: String,
    #[serde(rename = "type")]
    account_type: String,
    subtype: Option<String>,
    mask: Option<String>,
}

impl From<PlaidAccount> for AccountResponse {
    fn from(a: PlaidAccount) -> Self {
        AccountResponse {
            account_id: a.account_id,
            name: a.name,
            account_type: a.account_type,
            subtype: a.subtype,
            mask: a.mask,
        }
    }
}

pub async fn exchange_token(
    State(state): State<AppState>,
    Json(body): Json<ExchangeRequest>,
) -> AppResult<(StatusCode, Json<ExchangeResponse>)> {
    let public_token = body.public_token.ok_or_else(|| {
        crate::error::AppError::BadRequest("public_token is required".into())
    })?;

    let exchanged = state.plaid.exchange_public_token(&public_token).await?;
    let access_token = &exchanged.access_token;
    let item_id = &exchanged.item_id;

    let institution_name = state.plaid
        .get_institution_name(access_token)
        .await
        .unwrap_or_else(|_| "Unknown Institution".into());

    // Upsert plaid_items — update access_token if item already exists
    sqlx::query!(
        r#"
        INSERT INTO plaid_items (item_id, access_token, institution_name)
        VALUES ($1, $2, $3)
        ON CONFLICT (item_id) DO UPDATE
          SET access_token = EXCLUDED.access_token,
              institution_name = EXCLUDED.institution_name
        "#,
        item_id,
        access_token,
        institution_name,
    )
    .execute(&state.db)
    .await?;

    let accounts = state.plaid.get_accounts(access_token).await?;

    for account in &accounts {
        sqlx::query!(
            r#"
            INSERT INTO accounts (account_id, item_id, name, type, subtype, mask)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (account_id) DO UPDATE
              SET name = EXCLUDED.name,
                  type = EXCLUDED.type,
                  subtype = EXCLUDED.subtype,
                  mask = EXCLUDED.mask
            "#,
            account.account_id,
            item_id,
            account.name,
            account.account_type,
            account.subtype,
            account.mask,
        )
        .execute(&state.db)
        .await?;
    }

    Ok((
        StatusCode::OK,
        Json(ExchangeResponse {
            item_id: item_id.clone(),
            accounts: accounts.into_iter().map(Into::into).collect(),
        }),
    ))
}
