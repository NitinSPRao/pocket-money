# Design

## Context

Plaid offers two transaction APIs: the older `/transactions/get` (date-range polling) and the newer `/transactions/sync` (cursor-based incremental). The backend already uses `reqwest` for direct Plaid HTTP calls with no SDK. The DB has `plaid_items` (holds `access_token` per linked item) and `accounts` (child of item). No transaction storage exists yet.

## Goals / Non-Goals

**Goals:**
- Full initial sync + incremental re-sync via a single endpoint
- No duplicate transactions across syncs
- Stored cursor per item so re-sync is cheap
- Transactions visible in frontend immediately after sync

**Non-Goals:**
- Automatic/scheduled sync (manual trigger only)
- Webhook-driven real-time updates
- Transaction search, edit, or categorization

## Decisions

**Use `/transactions/sync` (cursor-based) over `/transactions/get`**
Cursor-based sync returns only deltas on subsequent calls — far cheaper than re-fetching by date range. Plaid recommends it for all new integrations. The cursor is persisted in `plaid_items` as a nullable `TEXT` column (`transactions_cursor`); `NULL` means first sync.

**Single `POST /transactions/sync` syncs all items**
Single-user app: no need to sync per-item. One endpoint iterates all rows in `plaid_items`, calls Plaid for each, and aggregates counts. Keeps the frontend simple (one button).

**`transactions` table schema**
```
transaction_id   TEXT PRIMARY KEY   -- Plaid's stable ID
account_id       TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE
amount           NUMERIC(12,2) NOT NULL   -- positive = debit, negative = credit
date             DATE NOT NULL
name             TEXT NOT NULL            -- merchant/description
category         TEXT                     -- primary category from personal_finance_category
pending          BOOLEAN NOT NULL DEFAULT false
created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
```
`personal_finance_category.primary` used for `category` (more accurate than the legacy `category` array). Falls back to first element of legacy `category` array if unavailable.

**Pagination loop in Rust**
`/transactions/sync` may return `has_more: true`. The `PlaidClient::transactions_sync()` method loops until `has_more` is false, accumulating all pages before returning, so the route handler sees a single complete result per item.

**Frontend: TransactionsList + sync button in page.tsx**
New `TransactionsList` component fetches `GET /transactions` and shows a feed. A "Sync Transactions" button calls `POST /transactions/sync` then increments a `syncKey` to trigger re-fetch. The sync button lives in the header next to the existing "Connect Account" button.

## Risks / Trade-offs

**Large initial sync**: First sync for an item with years of history may fetch thousands of transactions. Acceptable for a personal app; no pagination on `GET /transactions` for now (can add later).

**`transactions_cursor` migration**: Adding a nullable column to `plaid_items` is a safe non-breaking migration.

**Amount sign**: Plaid's sign convention (positive = debit) is counterintuitive but stored as-is to avoid confusion if Plaid data is ever compared directly.
