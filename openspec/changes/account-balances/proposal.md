# Proposal

## Why

Account cards show no balance, so the app can't be used as a quick net-worth or cash-flow snapshot. Additionally, transaction sync is manual — the user must click a button. Both gaps reduce the daily utility of the app.

## What Changes

- New `balance_current` column on `accounts` table (nullable NUMERIC)
- `PlaidAccount` Rust struct gains a `balances` field deserialized from Plaid's response
- Balance stored/updated on account upsert (at link time and on each balance refresh)
- `GET /accounts` response includes `balance_current` per account
- New `POST /accounts/refresh-balances` endpoint: re-fetches balances for all linked items and updates the DB
- Background tokio task in `main.rs` runs every 30 minutes: refreshes balances then syncs transactions
- `fly.toml` updated: `auto_stop_machines = "off"`, `min_machines_running = 1` so the machine stays up for the background task
- `AccountsList.tsx` updated to display balance on each account card
- Manual "Sync Transactions" button removed from `page.tsx` (auto-sync handles it; balance refresh called automatically)

## Capabilities

### New Capabilities

- **Account balance display**: Shows the current balance fetched from Plaid on each account card in the frontend.
- **Automatic background sync**: Refreshes account balances and syncs transactions every 30 minutes without user action, keeping data current automatically.

## Out of Scope

- Available balance or credit limit display
- Balance history or charts
- Configurable sync interval (30 min fixed for now)
- Push notifications when sync completes
