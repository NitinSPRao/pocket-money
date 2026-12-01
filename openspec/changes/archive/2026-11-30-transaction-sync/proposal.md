# Proposal

## Why

Linked accounts without transactions are not useful — the core value of Pocket Money is seeing spending. This change adds Plaid transaction sync so the user can view their actual transaction history.

## What Changes

- New `transactions` DB table storing Plaid transaction data
- New `transactions_cursor` column on `plaid_items` for Plaid's cursor-based incremental sync
- New `PlaidClient::transactions_sync()` method calling Plaid `/transactions/sync`
- New `POST /transactions/sync` backend endpoint: syncs all linked items and returns counts
- New `GET /transactions` backend endpoint: returns stored transactions with account context
- New `TransactionsList` frontend component: displays transactions in a feed below accounts
- Updated `page.tsx` to include the transactions feed with a manual sync button

## Capabilities

### New Capabilities

- **Transaction sync**: Fetches transactions from Plaid for all linked items using cursor-based incremental sync and stores them in the database.
- **Transaction list**: Retrieves stored transactions from the database and displays them in the frontend with date, merchant, amount, and category.

## Out of Scope

- Automatic background sync / webhooks (manual trigger only for now)
- Transaction search, filtering, or categorization editing
- Spending charts or budget tracking
- Transaction deletion
