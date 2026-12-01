# Tasks

## 1. Database Migrations

- [x] 1.1 Create `supabase/migrations/20261201000001_plaid_items.sql` with `plaid_items` table schema and verify file exists
- [x] 1.2 Create `supabase/migrations/20261201000002_accounts.sql` with `accounts` table schema and verify file exists
- [x] 1.3 Add `sqlx-cli` install step and run `sqlx migrate run --database-url $DATABASE_URL` — verify both tables exist in Supabase dashboard

## 2. Plaid HTTP Client (Rust)

- [x] 2.1 Add `reqwest` (with `json` feature) to `backend/Cargo.toml` and verify `cargo build` succeeds
- [x] 2.2 Create `backend/src/plaid/mod.rs` with `PlaidClient` struct (holds client_id, secret, base_url, reqwest::Client) and verify it compiles
- [x] 2.3 Implement `PlaidClient::create_link_token()` calling Plaid `/link/token/create` and verify method signature compiles
- [x] 2.4 Implement `PlaidClient::exchange_public_token()` calling Plaid `/item/public_token/exchange` and verify method signature compiles
- [x] 2.5 Implement `PlaidClient::get_accounts()` calling Plaid `/accounts/get` and verify method signature compiles
- [x] 2.6 Add `PlaidClient` to `AppState` and wire construction in `main.rs` — verify `cargo build` succeeds

## 3. Backend Routes

- [x] 3.1 Create `backend/src/routes/plaid.rs` with `POST /plaid/link-token` handler calling `PlaidClient::create_link_token` and returning `{"link_token": "..."}` — verify with `curl -X POST http://localhost:8080/plaid/link-token` returns a token
- [x] 3.2 Create `POST /plaid/exchange-token` handler: validate body, call exchange, call get_accounts, upsert `plaid_items` and `accounts` rows, return `{"item_id": "...", "accounts": [...]}` — verify with Plaid sandbox public token
- [x] 3.3 Create `backend/src/routes/accounts.rs` with `GET /accounts` handler querying DB, joining institution_name from `plaid_items` — verify returns `{"accounts": []}` with no accounts linked
- [x] 3.4 Register all new routes in `main.rs` router and verify `cargo build` succeeds
- [x] 3.5 Add `CORS_ORIGIN` env var support to `Config` and `CorsLayer` — verify preflight from configured origin returns 200

## 4. Frontend Component

- [x] 4.1 Install `react-plaid-link` in `frontend/`: `npm install react-plaid-link` — verify package appears in `package.json`
- [x] 4.2 Create `frontend/src/components/PlaidLink.tsx` — fetches link token from backend, calls `usePlaidLink`, renders "Connect Account" button styled per design system (accent bg, canvas text) — verify component renders without error
- [x] 4.3 Create `frontend/src/components/AccountsList.tsx` — fetches `GET /accounts` from backend, renders each account (institution, name, type, mask) using surface/border design tokens — verify renders empty state correctly
- [x] 4.4 Wire both components into `frontend/src/app/page.tsx` — verify page builds and shows empty state with "Connect Account" button

## 5. End-to-End Verification

- [x] 5.1 Start backend, open frontend dev server (`npm run dev`), click "Connect Account", complete Plaid sandbox flow with test credentials, verify accounts appear in list and in Supabase `accounts` table

## Workflow follow-up

- Run `openspec archive plaid-account-linking` after all tasks complete and e2e verified
