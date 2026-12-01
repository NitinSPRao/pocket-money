# Spec Delta

## Purpose

Stores and exposes the current account balance fetched from Plaid so the frontend can display it on each account card.

## ADDED Requirements

### Requirement: Balance stored per account
The backend SHALL store the current balance for each account in the `accounts` table and update it whenever balances are refreshed.

#### Scenario: Balance set at link time
- **WHEN** a user links an account via Plaid
- **THEN** the account row in `accounts` is written with the current balance from Plaid's response

#### Scenario: Balance updated on refresh
- **WHEN** `POST /accounts/refresh-balances` is called
- **THEN** the `balance_current` field for every account is updated with the latest value from Plaid

### Requirement: Balance included in accounts response
The `GET /accounts` response SHALL include a `balance_current` field for each account, which may be null if Plaid did not return a value.

#### Scenario: Balance present
- **WHEN** Plaid returns a current balance for an account
- **THEN** `GET /accounts` includes `"balance_current": <number>` for that account

#### Scenario: Balance absent
- **WHEN** Plaid returns no current balance for an account
- **THEN** `GET /accounts` includes `"balance_current": null` for that account

### Requirement: Balance displayed on account card
The frontend SHALL display the current balance on each account card when available.

#### Scenario: Balance shown
- **WHEN** an account has a non-null balance
- **THEN** the account card shows the balance formatted as currency (e.g. $1,234.56) using tabular-nums

#### Scenario: Balance absent
- **WHEN** an account has a null balance
- **THEN** no balance value is shown on the card
