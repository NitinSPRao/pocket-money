# Monthly Trend Specification (Delta)

## Purpose

Returns 6 months of aggregated spend and income totals so the frontend can render a trend chart showing whether spending is increasing or decreasing over time.

## ADDED Requirements

### Requirement: Monthly trend endpoint

`GET /spending/trend` returns totals for the most recent 6 complete calendar months (not including the current in-progress month), plus the current month-to-date.

Response:
```json
{
  "months": [
    { "year": 2026, "month": 7, "spend": 2100.00, "income": 5000.00 },
    { "year": 2026, "month": 8, "spend": 1950.00, "income": 5000.00 }
  ]
}
```

Months are ordered oldest-first. Pending transactions are excluded. Months with no transactions appear with `spend: 0` and `income: 0`.

#### Scenario: Full 6-month history

When 6 or more months of transactions exist, returns exactly 7 entries (6 complete + current MTD).

#### Scenario: Fewer than 6 months of data

Returns however many months have data, plus current MTD. Months with no transactions are omitted.

#### Scenario: Current month included

The last entry in `months` always reflects the current calendar month to date.
