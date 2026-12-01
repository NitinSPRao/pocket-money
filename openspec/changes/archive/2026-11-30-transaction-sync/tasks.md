# Tasks

## 1. Database Migrations

- [x] 1.1 Create `supabase/migrations/20261201000003_transactions_cursor.sql` adding nullable `transactions_cursor TEXT` column to `plaid_items` — verify file exists
- [x] 1.2 Create `supabase/migrations/20261201000004_transactions.sql` with `transactions` table (`transaction_id` PK, `account_id` FK, `amount NUMERIC(12,2)`, `date DATE`, `name TEXT`, `category TEXT`, `pending BOOLEAN`, `created_at TIMESTAMPTZ`) with RLS enabled — verify file exists
- [x] 1.3 Run `sqlx migrate run --database-url $DATABASE_URL` from `backend/` — verify both new tables/columns exist in Supabase

## 2. Plaid HTTP Client (Rust)

- [x] 2.1 Add `TransactionsSyncResponse` and `PlaidTransaction` structs to `backend/src/plaid/mod.rs` (fields: `added`, `modified`, `removed` as `Vec<PlaidTransaction>`, `next_cursor: String`, `has_more: bool`) — verify it compiles
- [x] 2.2 Implement `PlaidClient::transactions_sync(access_token, cursor: Option<&str>)` calling Plaid `/transactions/sync` and looping until `has_more` is false, returning aggregated `(added, modified, removed, next_cursor)` — verify method signature compiles

## 3. Backend Routes

- [x] 3.1 Create `backend/src/routes/transactions.rs` with `POST /transactions/sync` handler: fetch all `plaid_items` rows, call `transactions_sync` per item, upsert added/modified into `transactions`, delete removed by `transaction_id`, update `transactions_cursor` on item, return `{"added": N, "modified": N, "removed": N}` — verify `cargo build` succeeds
- [x] 3.2 Add `GET /transactions` handler in `backend/src/routes/transactions.rs`: query `transactions` JOIN `accounts` JOIN `plaid_items`, order by `date DESC`, return `{"transactions": [...]}` — verify `cargo build` succeeds
- [x] 3.3 Register `POST /transactions/sync` and `GET /transactions` routes in `backend/src/main.rs` and add `pub mod transactions` to `backend/src/routes/mod.rs` — verify `cargo build` succeeds

## 4. Frontend Component

- [x] 4.1 Create `frontend/src/components/TransactionsList.tsx` — fetches `GET /transactions`, renders each transaction (date, name, category, amount with sign formatting using tabular class), shows empty-state prompt when no transactions — verify component renders without error
- [x] 4.2 Update `frontend/src/app/page.tsx` to import `TransactionsList`, add a "Sync Transactions" button to the header that calls `POST /transactions/sync` and increments a `syncKey` to re-fetch the list, render `TransactionsList` below `AccountsList` — verify page builds

## 5. End-to-End Verification

- [x] 5.1 Start backend and frontend dev server, click "Sync Transactions" in the UI, verify transactions appear in the list and in the Supabase `transactions` table

## Workflow follow-up

- Run `openspec archive transaction-sync` after all tasks complete and e2e verified
