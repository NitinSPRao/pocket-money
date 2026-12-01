# Transactions List Specification

## Purpose

Returns stored transactions from the database with account and institution context for display in the frontend.

## Requirements

### Requirement: Transaction list endpoint
The backend SHALL expose `GET /transactions` returning all stored transactions ordered by date descending, with account name and institution name joined from related tables.

#### Scenario: Transactions exist
- **WHEN** client sends `GET /transactions` and transactions are stored
- **THEN** backend returns HTTP 200 with `{"transactions": [{transaction_id, account_id, account_name, institution_name, name, amount, date, category, pending}]}`

#### Scenario: No transactions synced yet
- **WHEN** client sends `GET /transactions` and no transactions are stored
- **THEN** backend returns HTTP 200 with `{"transactions": []}`

### Requirement: Amount sign convention
Transaction amounts in the response SHALL use Plaid's sign convention: positive values represent money leaving the account (debits/purchases), negative values represent money entering the account (credits/refunds).

#### Scenario: Debit transaction
- **WHEN** a debit purchase transaction is returned
- **THEN** `amount` is a positive number

#### Scenario: Credit or refund transaction
- **WHEN** a credit or refund transaction is returned
- **THEN** `amount` is a negative number

### Requirement: Frontend displays transactions
The frontend SHALL show a transactions feed below the accounts list, with a "Sync Transactions" button that triggers `POST /transactions/sync` and refreshes the list.

#### Scenario: Transactions displayed
- **WHEN** transactions are present
- **THEN** each row shows date, merchant name, category, and amount formatted to two decimal places

#### Scenario: Empty state before first sync
- **WHEN** no transactions are stored
- **THEN** a prompt to sync is shown

#### Scenario: Sync button triggers refresh
- **WHEN** user clicks "Sync Transactions"
- **THEN** frontend calls `POST /transactions/sync`, then re-fetches `GET /transactions` and updates the list
