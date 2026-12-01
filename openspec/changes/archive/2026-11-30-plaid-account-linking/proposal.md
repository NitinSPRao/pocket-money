# Proposal

## Why

Pocket Money has no way to connect bank accounts yet. Plaid account linking is the foundation every other feature depends on — without it there are no transactions to sync, no balances to show, no budgets to track.

## What Changes

- **Backend**: New Plaid HTTP client module wrapping reqwest calls to Plaid REST API
- **Backend**: `POST /plaid/link-token` — creates a Plaid Link token for the frontend widget
- **Backend**: `POST /plaid/exchange-token` — exchanges Plaid public token for access token, stores item + accounts in DB
- **Backend**: `GET /accounts` — returns list of connected accounts from DB
- **Database**: New migrations — `plaid_items` and `accounts` tables in Supabase
- **Frontend**: Install `react-plaid-link`, add "Connect Account" button that opens Plaid Link widget
- **Frontend**: `GET /accounts` page section showing connected accounts

## Capabilities

### New Capabilities

- `plaid/item-connection`: Full flow of connecting a financial institution via Plaid — link token creation, public token exchange, and secure access token storage
- `accounts/list`: Retrieving and displaying the list of connected financial accounts

### Modified Capabilities

(none)

## Impact

- Adds `plaid_items` and `accounts` tables to Supabase (new migrations)
- Adds `reqwest` and `uuid` dependencies to Rust backend
- Adds `react-plaid-link` to Next.js frontend
- Plaid access tokens stored in DB — must never be logged or returned to frontend
- `PLAID_ENV` determines sandbox vs production Plaid API endpoint
