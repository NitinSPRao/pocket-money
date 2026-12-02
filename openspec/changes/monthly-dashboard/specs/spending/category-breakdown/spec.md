# Category Breakdown Specification (Delta)

## Purpose

Returns aggregated transaction totals by category for a given month, split into spend and income, so the user can see where money is going and how much was earned vs spent.

## ADDED Requirements

### Requirement: Category breakdown endpoint

`GET /spending/summary` accepts optional `year` and `month` query parameters (integers). When omitted, defaults to the current calendar month in UTC.

Returns a JSON object:
```json
{
  "year": 2026,
  "month": 12,
  "spend_total": 1234.56,
  "income_total": 5000.00,
  "categories": [
    { "category": "Food & Drink", "total": 320.50, "pct_of_spend": 25.9 }
  ]
}
```

`categories` contains spend categories only (amount > 0, pending = false). Rows are sorted by `total` descending. Transactions with null category appear under `"Other"`. `pct_of_spend` is each category's share of `spend_total`, rounded to one decimal.

Income transactions (amount < 0) contribute to `income_total` only and do not appear in `categories`.

#### Scenario: Current month default

When no query params are given, the response reflects the current calendar month.

#### Scenario: Historical month

When `year=2026&month=11` is given, the response reflects November 2026 only.

#### Scenario: Empty month

When no non-pending transactions exist for the requested month, `spend_total` and `income_total` are 0 and `categories` is an empty array.

#### Scenario: Pending transactions excluded

Transactions with `pending = true` are excluded from all totals and category rows.
