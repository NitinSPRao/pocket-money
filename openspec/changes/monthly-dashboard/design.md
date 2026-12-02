# Design

## Context

See proposal.md — Why. The existing schema has `transactions (transaction_id, account_id, amount, date, category, pending)` and `accounts (account_id, balance_current)`. All aggregation runs in Postgres via `sqlx::query!`. Frontend is Next.js with Tailwind v4. No charting library is currently installed.

## Goals / Non-Goals

**Goals**: Four new backend endpoints; one new DB migration; a dashboard section in the frontend with charts; re-use of existing sync infrastructure.

**Non-Goals**: Custom category mapping; recurring transaction detection; multi-user; export/CSV.

## Decisions

### Charting library: Recharts

Recharts is React-native (renders as SVG, no canvas), tree-shakeable, has zero native dependencies, and covers all needed chart types (ResponsiveContainer, BarChart, PieChart/Cell). Alternative was Chart.js (canvas, more setup, imperative API). Recharts wins for a Next.js SSR-safe, composable approach.

### Backend: single `spending.rs` module with 4 handlers

All spending/dashboard endpoints live in `backend/src/routes/spending.rs`. Route registration in `main.rs`. No new modules needed.

### Budget limits storage: simple `budget_limits` table

```sql
CREATE TABLE budget_limits (
  category TEXT PRIMARY KEY,
  monthly_limit NUMERIC(12,2) NOT NULL CHECK (monthly_limit >= 0)
);
```

No user_id — single-user app. UPSERT on POST. DELETE on `monthly_limit = 0`.

### Income vs spend distinction

Plaid signs amounts as: positive = money out (debit/expense), negative = money in (credit/income). The backend applies `CASE WHEN amount > 0 THEN 'spend' ELSE 'income' END` in SQL. No explicit `type` column needed.

### Net worth: server-side SUM

The `/spending/net-worth` endpoint runs `SELECT SUM(balance_current) FROM accounts` rather than summing client-side from the accounts list. Simpler and consistent.

### Frontend layout

Dashboard section renders above TransactionsList in `page.tsx`. Three sub-components:
- `NetWorthCard.tsx` — single figure, refreshes on `syncKey`
- `SpendingChart.tsx` — donut (category breakdown) + month selector; fetches `/spending/summary`
- `TrendChart.tsx` — 6-bar chart from `/spending/trend`
- `BudgetList.tsx` — progress bars from `/spending/budgets`

All share the same `syncKey` prop passed from `page.tsx`.

### sqlx offline cache

After adding new `sqlx::query!` macros, re-run `cargo sqlx prepare --database-url $DATABASE_URL` and commit the updated `.sqlx/` files.

## Migration

```sql
-- supabase/migrations/20261201000006_budget_limits.sql
CREATE TABLE IF NOT EXISTS budget_limits (
  category TEXT PRIMARY KEY,
  monthly_limit NUMERIC(12,2) NOT NULL CHECK (monthly_limit >= 0)
);
```

## API Summary

| Method | Path | Description |
|--------|------|-------------|
| GET | `/spending/summary` | Category totals + income for a month |
| GET | `/spending/trend` | 6-month spend/income history |
| GET | `/spending/net-worth` | Sum of all account balances |
| GET | `/spending/budgets` | Budget limits with current-month spend |
| POST | `/spending/budgets` | Set/update/delete a budget limit |
