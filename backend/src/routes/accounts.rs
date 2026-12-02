use axum::{extract::{Path, State}, http::StatusCode, response::Json};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::{error::AppResult, state::AppState};

pub async fn refresh_balances(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    crate::sync::sync_all(&state.db, &state.plaid)
        .await
        .map_err(|e| crate::error::AppError::BadGateway(e.to_string()))?;
    Ok((StatusCode::OK, Json(json!({ "ok": true }))))
}

#[derive(Serialize)]
struct AccountRow {
    hidden: bool,
    account_id: String,
    name: String,
    #[serde(rename = "type")]
    account_type: String,
    subtype: Option<String>,
    mask: Option<String>,
    institution_name: String,
    balance_current: Option<Decimal>,
    excluded_from_net_worth: bool,
}

pub async fn list_accounts(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let rows = sqlx::query!(
        r#"
        SELECT a.account_id, a.name, a.type, a.subtype, a.mask, p.institution_name, a.balance_current, a.excluded_from_net_worth, a.hidden
        FROM accounts a
        JOIN plaid_items p ON a.item_id = p.item_id
        WHERE a.hidden = FALSE
        ORDER BY a.created_at ASC
        "#
    )
    .fetch_all(&state.db)
    .await?;

    let accounts: Vec<AccountRow> = rows
        .into_iter()
        .map(|r| AccountRow {
            account_id: r.account_id,
            name: r.name,
            account_type: r.r#type,
            subtype: r.subtype,
            mask: r.mask,
            institution_name: r.institution_name,
            balance_current: r.balance_current,
            excluded_from_net_worth: r.excluded_from_net_worth,
            hidden: false,
        })
        .collect();

    Ok((StatusCode::OK, Json(json!({ "accounts": accounts }))))
}

pub async fn list_all_accounts(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let rows = sqlx::query!(
        r#"
        SELECT a.account_id, a.name, a.type, a.subtype, a.mask, p.institution_name, a.balance_current, a.excluded_from_net_worth, a.hidden
        FROM accounts a
        JOIN plaid_items p ON a.item_id = p.item_id
        ORDER BY a.hidden ASC, a.created_at ASC
        "#
    )
    .fetch_all(&state.db)
    .await?;

    let accounts: Vec<AccountRow> = rows
        .into_iter()
        .map(|r| AccountRow {
            account_id: r.account_id,
            name: r.name,
            account_type: r.r#type,
            subtype: r.subtype,
            mask: r.mask,
            institution_name: r.institution_name,
            balance_current: r.balance_current,
            excluded_from_net_worth: r.excluded_from_net_worth,
            hidden: r.hidden,
        })
        .collect();

    Ok((StatusCode::OK, Json(json!({ "accounts": accounts }))))
}

#[derive(Deserialize)]
pub struct SetHiddenBody {
    pub hidden: bool,
}

pub async fn set_account_hidden(
    State(state): State<AppState>,
    Path(account_id): Path<String>,
    Json(body): Json<SetHiddenBody>,
) -> AppResult<(StatusCode, Json<Value>)> {
    sqlx::query!(
        "UPDATE accounts SET hidden = $1 WHERE account_id = $2",
        body.hidden,
        account_id,
    )
    .execute(&state.db)
    .await?;

    Ok((StatusCode::OK, Json(json!({ "ok": true }))))
}
