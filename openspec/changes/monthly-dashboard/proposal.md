# Proposal

## Why

A raw transaction list and account names answer "what happened?" but not "how am I doing?" The core value of a budget app is turning stored data into insight: how much did I spend this month, in what categories, is that more or less than income, how does it compare to last month, and am I on track against my goals? All the raw data already exists in Supabase — this change surfaces it as a dashboard.

This change supersedes the existing `spending-summary` change (simple sorted list, unimplemented) with a richer, chart-driven dashboard that covers all primary Rocket Money–style insights.

## What Changes

- New `GET /spending/summary` backend endpoint: monthly category totals, income vs expense split, optional `year`/`month` params
- New `GET /spending/trend` backend endpoint: last 6 months of total spend + income, for the trend chart
- New `GET /spending/net-worth` backend endpoint: sum of all `balance_current` values across accounts
- New `spending/budget_limits` database table: per-category monthly spend caps set by the user
- New `GET /spending/budgets` and `POST /spending/budgets` backend endpoints: read and write budget limits
- New dashboard page section above transactions: donut chart (category breakdown), net worth figure, cash flow bar chart (income vs spend by month), budget progress bars

## Capabilities

### New Capabilities

- `spending/category-breakdown`: Aggregates transactions by category for a given month, distinguishing spend from income, and returns ranked totals with percentage of total spend.
- `spending/monthly-trend`: Returns 6 months of total spend and total income so the frontend can render a trend chart.
- `spending/net-worth`: Returns the sum of all current account balances as a single net-worth figure.
- `spending/budget-limits`: Allows the user to set a monthly spend cap per category; the system tracks remaining budget against actual spend.

### Modified Capabilities

- `accounts/list`: Returns `balance_current` per account (already implemented in account-balances change; the net-worth endpoint aggregates these server-side rather than summing client-side).

## Impact

- **Backend**: 4 new route handlers in `backend/src/routes/spending.rs`; new migration for `budget_limits` table
- **Frontend**: New `Dashboard.tsx` component with charts; Recharts or Chart.js as charting library; inserted above `TransactionsList` in `page.tsx`
- **Database**: New `budget_limits (category TEXT PRIMARY KEY, monthly_limit NUMERIC(12,2))` table
- **sqlx offline cache**: Must re-run `cargo sqlx prepare` after adding new query macros
