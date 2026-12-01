# Transactions Sync Specification

## Purpose

Fetches transactions from Plaid for all linked items using cursor-based incremental sync and persists them in the database, enabling full and incremental refreshes without duplicates.

## Requirements

### Requirement: Transaction sync endpoint
The backend SHALL expose `POST /transactions/sync` that triggers a Plaid transaction sync for every linked item and returns the counts of added, modified, and removed transactions.

#### Scenario: Successful sync with linked items
- **WHEN** client sends `POST /transactions/sync` and at least one item is linked
- **THEN** backend syncs all items and returns HTTP 200 with `{"added": N, "modified": N, "removed": N}`

#### Scenario: Sync with no linked items
- **WHEN** client sends `POST /transactions/sync` and no items are linked
- **THEN** backend returns HTTP 200 with `{"added": 0, "modified": 0, "removed": 0}`

### Requirement: Cursor-based incremental sync
The backend SHALL use Plaid's `/transactions/sync` cursor to fetch only new changes since the last sync, and persist the returned cursor for the next call.

#### Scenario: First sync for an item
- **WHEN** an item has no stored cursor
- **THEN** backend calls Plaid `/transactions/sync` with no cursor, retrieves all historical transactions, and stores the returned cursor

#### Scenario: Subsequent sync for an item
- **WHEN** an item has a stored cursor
- **THEN** backend calls Plaid `/transactions/sync` with that cursor and processes only the delta

#### Scenario: Paginated response
- **WHEN** Plaid returns `has_more: true`
- **THEN** backend continues fetching pages until `has_more` is false before persisting the cursor

### Requirement: Transaction upsert on sync
On sync the backend SHALL insert new transactions, update modified ones, and remove deleted ones from the `transactions` table.

#### Scenario: Added transactions persisted
- **WHEN** Plaid sync returns transactions in the `added` array
- **THEN** each transaction is upserted into `transactions` by `transaction_id`

#### Scenario: Modified transactions updated
- **WHEN** Plaid sync returns transactions in the `modified` array
- **THEN** each matching `transaction_id` row in `transactions` is updated with the new values

#### Scenario: Removed transactions deleted
- **WHEN** Plaid sync returns transaction IDs in the `removed` array
- **THEN** those rows are deleted from `transactions`
