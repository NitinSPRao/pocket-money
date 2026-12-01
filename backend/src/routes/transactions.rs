use axum::{extract::State, http::StatusCode, response::Json};
use rust_decimal::Decimal;
use serde::Serialize;
use serde_json::{json, Value};
use std::convert::TryFrom;

use crate::{error::AppResult, state::AppState};

pub async fn sync_transactions(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let items = sqlx::query!(
        "SELECT item_id, access_token, transactions_cursor FROM plaid_items"
    )
    .fetch_all(&state.db)
    .await?;

    let mut total_added = 0usize;
    let mut total_modified = 0usize;
    let mut total_removed = 0usize;

    for item in items {
        let cursor = item.transactions_cursor.as_deref();
        let (added, modified, removed, next_cursor) = state
            .plaid
            .transactions_sync(&item.access_token, cursor)
            .await
            .map_err(|e| crate::error::AppError::BadGateway(e.to_string()))?;

        for tx in &added {
            let category = tx
                .personal_finance_category
                .as_ref()
                .map(|c| c.primary.clone())
                .or_else(|| tx.category.as_ref().and_then(|v| v.first().cloned()));

            let amount = Decimal::try_from(tx.amount).unwrap_or_default();
            let date = tx.date.parse::<chrono::NaiveDate>().unwrap_or_default();

            sqlx::query!(
                r#"
                INSERT INTO transactions (transaction_id, account_id, amount, date, name, category, pending)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (transaction_id) DO UPDATE
                  SET account_id = EXCLUDED.account_id,
                      amount     = EXCLUDED.amount,
                      date       = EXCLUDED.date,
                      name       = EXCLUDED.name,
                      category   = EXCLUDED.category,
                      pending    = EXCLUDED.pending
                "#,
                tx.transaction_id,
                tx.account_id,
                amount,
                date,
                tx.name,
                category,
                tx.pending,
            )
            .execute(&state.db)
            .await?;
        }

        for tx in &modified {
            let category = tx
                .personal_finance_category
                .as_ref()
                .map(|c| c.primary.clone())
                .or_else(|| tx.category.as_ref().and_then(|v| v.first().cloned()));

            let amount = Decimal::try_from(tx.amount).unwrap_or_default();
            let date = tx.date.parse::<chrono::NaiveDate>().unwrap_or_default();

            sqlx::query!(
                r#"
                INSERT INTO transactions (transaction_id, account_id, amount, date, name, category, pending)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (transaction_id) DO UPDATE
                  SET account_id = EXCLUDED.account_id,
                      amount     = EXCLUDED.amount,
                      date       = EXCLUDED.date,
                      name       = EXCLUDED.name,
                      category   = EXCLUDED.category,
                      pending    = EXCLUDED.pending
                "#,
                tx.transaction_id,
                tx.account_id,
                amount,
                date,
                tx.name,
                category,
                tx.pending,
            )
            .execute(&state.db)
            .await?;
        }

        for removed_tx in &removed {
            sqlx::query!(
                "DELETE FROM transactions WHERE transaction_id = $1",
                removed_tx.transaction_id
            )
            .execute(&state.db)
            .await?;
        }

        sqlx::query!(
            "UPDATE plaid_items SET transactions_cursor = $1 WHERE item_id = $2",
            next_cursor,
            item.item_id,
        )
        .execute(&state.db)
        .await?;

        total_added += added.len();
        total_modified += modified.len();
        total_removed += removed.len();
    }

    Ok((
        StatusCode::OK,
        Json(json!({
            "added": total_added,
            "modified": total_modified,
            "removed": total_removed,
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

pub async fn list_transactions(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let rows = sqlx::query!(
        r#"
        SELECT
            t.transaction_id,
            t.account_id,
            a.name AS account_name,
            p.institution_name,
            t.name,
            t.amount,
            t.date,
            t.category,
            t.pending
        FROM transactions t
        JOIN accounts a ON t.account_id = a.account_id
        JOIN plaid_items p ON a.item_id = p.item_id
        ORDER BY t.date DESC, t.created_at DESC
        "#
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

    Ok((StatusCode::OK, Json(json!({ "transactions": transactions }))))
}
