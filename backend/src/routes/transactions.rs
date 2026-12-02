use axum::{extract::{Path, Query, State}, http::StatusCode, response::Json};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::{error::AppResult, state::AppState};

pub async fn sync_transactions(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let result = crate::sync::sync_all(&state.db, &state.plaid)
        .await
        .map_err(|e| crate::error::AppError::BadGateway(e.to_string()))?;

    Ok((
        StatusCode::OK,
        Json(json!({
            "added": result.added,
            "modified": result.modified,
            "removed": result.removed,
        })),
    ))
}

#[derive(Serialize)]
struct TransactionRow {
    transaction_id: String,
    account_id: String,
    account_name: String,
    institution_name: String,
    name: String,
    amount: Decimal,
    date: chrono::NaiveDate,
    category: Option<String>,
    pending: bool,
}

#[derive(Deserialize)]
pub struct PageParams {
    #[serde(default = "default_limit")]
    limit: i64,
    #[serde(default)]
    offset: i64,
}

fn default_limit() -> i64 { 20 }

pub async fn list_transactions(
    State(state): State<AppState>,
    Query(params): Query<PageParams>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let limit = params.limit.clamp(1, 100);
    let offset = params.offset.max(0);

    let total: i64 = sqlx::query_scalar!("SELECT COUNT(*) FROM transactions")
        .fetch_one(&state.db)
        .await?
        .unwrap_or(0);

    let rows = sqlx::query!(
        r#"
        SELECT
            t.transaction_id,
            t.account_id,
            a.name AS account_name,
            p.institution_name,
            COALESCE(t.custom_name, t.name) AS "name!",
            t.amount,
            t.date,
            COALESCE(t.custom_category, t.category) AS category,
            t.pending
        FROM transactions t
        JOIN accounts a ON t.account_id = a.account_id
        JOIN plaid_items p ON a.item_id = p.item_id
        ORDER BY t.date DESC, t.created_at DESC
        LIMIT $1 OFFSET $2
        "#,
        limit,
        offset,
    )
    .fetch_all(&state.db)
    .await?;

    let transactions: Vec<TransactionRow> = rows
        .into_iter()
        .map(|r| TransactionRow {
            transaction_id: r.transaction_id,
            account_id: r.account_id,
            account_name: r.account_name,
            institution_name: r.institution_name,
            name: r.name,
            amount: r.amount,
            date: r.date,
            category: r.category,
            pending: r.pending,
        })
        .collect();

    Ok((StatusCode::OK, Json(json!({
        "transactions": transactions,
        "total": total,
        "limit": limit,
        "offset": offset,
    }))))
}

#[derive(Deserialize)]
pub struct UpdateTransactionBody {
    name: Option<String>,
    category: Option<String>,
}

pub async fn update_transaction(
    State(state): State<AppState>,
    Path(transaction_id): Path<String>,
    Json(body): Json<UpdateTransactionBody>,
) -> AppResult<(StatusCode, Json<Value>)> {
    sqlx::query!(
        r#"
        UPDATE transactions
        SET
            custom_name     = COALESCE($2, custom_name),
            custom_category = COALESCE($3, custom_category)
        WHERE transaction_id = $1
        "#,
        transaction_id,
        body.name,
        body.category,
    )
    .execute(&state.db)
    .await?;

    Ok((StatusCode::OK, Json(json!({ "ok": true }))))
}
