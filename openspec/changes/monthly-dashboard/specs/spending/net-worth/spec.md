# Net Worth Specification (Delta)

## Purpose

Returns the sum of all current account balances so the user can see their total net worth across all linked accounts at a glance.

## ADDED Requirements

### Requirement: Net worth endpoint

`GET /spending/net-worth` returns the sum of `balance_current` across all accounts where `balance_current IS NOT NULL`.

Response:
```json
{ "net_worth": 12345.67 }
```

Accounts with null `balance_current` (never synced) are excluded from the sum. If all accounts have null balances, `net_worth` is `null`.

#### Scenario: Multiple accounts

Net worth is the arithmetic sum of all non-null `balance_current` values. Credit card balances (which Plaid returns as positive) are included as-is.

#### Scenario: No accounts

When no accounts are linked, `net_worth` is `null`.

#### Scenario: No synced balances

When accounts exist but all have null `balance_current`, `net_worth` is `null`.
