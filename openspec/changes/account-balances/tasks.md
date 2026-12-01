# Tasks

## 1. Database Migration

- [ ] 1.1 Create `supabase/migrations/20261201000005_account_balance.sql` adding nullable `balance_current NUMERIC(12,2)` column to `accounts` — verify file exists
- [ ] 1.2 Run `sqlx migrate run --source ../supabase/migrations --database-url $DATABASE_URL` from `backend/` — verify column exists in Supabase

## 2. Plaid Client

- [ ] 2.1 Add `AccountBalances` struct (`current: Option<f64>`) and `balances: Option<AccountBalances>` field to `PlaidAccount` in `backend/src/plaid/mod.rs` — verify `cargo check` passes

## 3. Shared Sync Module

- [ ] 3.1 Create `backend/src/sync.rs` with `pub async fn sync_all(db: &PgPool, plaid: &PlaidClient) -> anyhow::Result<SyncResult>` that: fetches all `plaid_items`, calls `get_accounts` per item and upserts `balance_current`, then calls `transactions_sync` per item and upserts/deletes transactions and updates cursor — verify `cargo build` succeeds
- [ ] 3.2 Add `pub mod sync;` to `backend/src/main.rs` and update `POST /transactions/sync` handler in `backend/src/routes/transactions.rs` to delegate to `sync::sync_all` — verify `cargo build` succeeds

## 4. Balance Refresh Route

- [ ] 4.1 Add `POST /accounts/refresh-balances` handler in `backend/src/routes/accounts.rs` that calls `sync::sync_all` and returns `{"ok": true}` — register the route in `backend/src/main.rs` — verify `cargo build` succeeds

## 5. Update GET /accounts

- [ ] 5.1 Add `balance_current` to `AccountRow` struct and SELECT query in `backend/src/routes/accounts.rs`, and include it in the JSON response — verify `cargo build` succeeds

## 6. Background Sync Task

- [ ] 6.1 In `backend/src/main.rs`, after building `AppState`, spawn a tokio background task that sleeps 30 minutes then calls `sync::sync_all`, logs errors, and loops — verify `cargo build` succeeds

## 7. fly.toml

- [ ] 7.1 Update `backend/fly.toml`: set `auto_stop_machines = "off"` and `min_machines_running = 1` — verify file is valid with `fly config validate -c backend/fly.toml`

## 8. Frontend

- [ ] 8.1 Update `AccountsList.tsx` to include `balance_current` in the `Account` interface and display it formatted as USD currency using `tabular` class when non-null
- [ ] 8.2 Remove the "Sync Transactions" button and `syncing` state from `frontend/src/app/page.tsx`, remove the `syncTransactions` callback and `syncKey` state — verify `npm run build` passes

## 9. End-to-End Verification

- [ ] 9.1 Restart backend, verify account cards show balances, wait 30 min (or trigger `POST /accounts/refresh-balances` manually) and verify balances and transactions update without user action

## Workflow follow-up

- Run `openspec archive account-balances` after all tasks complete and e2e verified
