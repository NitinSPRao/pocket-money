use anyhow::Result;
use rust_decimal::Decimal;
use sqlx::PgPool;
use std::convert::TryFrom;

use crate::plaid::PlaidClient;

pub struct SyncResult {
    pub added: usize,
    pub modified: usize,
    pub removed: usize,
}

pub async fn sync_all(db: &PgPool, plaid: &PlaidClient) -> Result<SyncResult> {
    let items = sqlx::query!(
        "SELECT item_id, access_token, transactions_cursor FROM plaid_items"
    )
    .fetch_all(db)
    .await?;

    let mut total_added = 0usize;
    let mut total_modified = 0usize;
    let mut total_removed = 0usize;

    for item in items {
        // Refresh balances
        if let Ok(accounts) = plaid.get_accounts(&item.access_token).await {
            for account in &accounts {
                let balance = account
                    .balances
                    .as_ref()
                    .and_then(|b| b.current)
                    .and_then(|v| Decimal::try_from(v).ok());

                sqlx::query!(
                    r#"
                    UPDATE accounts
                    SET balance_current = $1
                    WHERE account_id = $2
                    "#,
                    balance,
                    account.account_id,
                )
                .execute(db)
                .await?;
            }
        }

        // Trigger fresh pull from bank, then wait briefly for Plaid to process
        let _ = plaid.transactions_refresh(&item.access_token).await;
        tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;

        // Sync transactions
        let cursor = item.transactions_cursor.as_deref();
        let (added, modified, removed, next_cursor) =
            plaid.transactions_sync(&item.access_token, cursor).await?;

        for tx in added.iter().chain(modified.iter()) {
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
            .execute(db)
            .await?;
        }

        for removed_tx in &removed {
            sqlx::query!(
                "DELETE FROM transactions WHERE transaction_id = $1",
                removed_tx.transaction_id
            )
            .execute(db)
            .await?;
        }

        sqlx::query!(
            "UPDATE plaid_items SET transactions_cursor = $1 WHERE item_id = $2",
            next_cursor,
            item.item_id,
        )
        .execute(db)
        .await?;

        total_added += added.len();
        total_modified += modified.len();
        total_removed += removed.len();
    }

    Ok(SyncResult { added: total_added, modified: total_modified, removed: total_removed })
}
