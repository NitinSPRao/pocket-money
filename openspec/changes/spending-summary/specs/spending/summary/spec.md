# Spec Delta

## Purpose

Aggregates stored transactions by category for a given month and returns ranked totals so the user can see where money is going.

## ADDED Requirements

### Requirement: Spending summary endpoint
The backend SHALL expose `GET /spending/summary` returning per-category spending totals for a specified month, ordered by total amount descending, covering only non-pending debit transactions.

#### Scenario: Month with transactions
- **WHEN** client sends `GET /spending/summary?year=2024&month=11` and debit transactions exist for that month
- **THEN** backend returns HTTP 200 with `{"year": 2024, "month": 11, "categories": [{"category": "Food and Drink", "total": 312.50}, ...]}`

#### Scenario: Month with no transactions
- **WHEN** client sends `GET /spending/summary` for a month with no stored transactions
- **THEN** backend returns HTTP 200 with `{"categories": []}`

#### Scenario: Default to current month
- **WHEN** client sends `GET /spending/summary` with no query parameters
- **THEN** backend uses the current calendar month

#### Scenario: Pending transactions excluded
- **WHEN** a transaction has `pending = true`
- **THEN** it is excluded from all category totals

#### Scenario: Credits excluded
- **WHEN** a transaction has a negative amount (credit/refund)
- **THEN** it is excluded from category totals

### Requirement: Frontend displays spending summary
The frontend SHALL show a spending summary section for the current month above the transaction feed, listing categories sorted by total amount descending.

#### Scenario: Summary displayed
- **WHEN** spending data exists for the current month
- **THEN** each row shows the category name and total formatted as currency

#### Scenario: Empty state
- **WHEN** no spending data exists for the current month
- **THEN** no summary section is shown
