# Budget Limits Specification (Delta)

## Purpose

Allows the user to set a monthly spend cap per category. The system tracks actual spend against the cap and returns remaining budget so the user can see at a glance whether they are on track.

## ADDED Requirements

### Requirement: Read budget limits

`GET /spending/budgets` returns all budget limits with current-month actual spend and remaining amount.

Response:
```json
{
  "year": 2026,
  "month": 12,
  "budgets": [
    {
      "category": "Food & Drink",
      "monthly_limit": 400.00,
      "spent": 320.50,
      "remaining": 79.50
    }
  ]
}
```

`spent` reflects current month non-pending transactions in that category. `remaining` is `monthly_limit - spent`; it may be negative if over budget.

#### Scenario: No budgets set

Returns `budgets: []`.

#### Scenario: Category with no spend this month

`spent` is 0 and `remaining` equals `monthly_limit`.

#### Scenario: Over-budget category

`remaining` is negative when `spent > monthly_limit`.

### Requirement: Set budget limit

`POST /spending/budgets` with body `{ "category": "Food & Drink", "monthly_limit": 400.00 }` creates or replaces the budget for that category.

Returns `{ "ok": true }` on success.

#### Scenario: Update existing budget

Posting for a category that already has a limit replaces the old limit.

#### Scenario: Zero limit removes budget

Posting `monthly_limit: 0` deletes the budget for that category.

#### Scenario: Invalid input

Posting a negative `monthly_limit` returns HTTP 400.
