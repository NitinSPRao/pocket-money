# Tasks

## 1. Database Migration

- [x] 1.1 Create `supabase/migrations/20261201000006_budget_limits.sql` with `CREATE TABLE IF NOT EXISTS budget_limits (category TEXT PRIMARY KEY, monthly_limit NUMERIC(12,2) NOT NULL CHECK (monthly_limit >= 0))` — verify file exists
- [x] 1.2 Run `sqlx migrate run --source ../supabase/migrations --database-url $DATABASE_URL` from `backend/` — verify table exists in Supabase

## 2. Backend: spending.rs

- [x] 2.1 Create `backend/src/routes/spending.rs` with `get_summary` handler: accepts optional `year`/`month` query params (default current month UTC), queries transactions grouped by category where `pending = false`, splits spend (amount > 0) from income (amount < 0), returns `{year, month, spend_total, income_total, categories: [{category, total, pct_of_spend}]}` sorted by total desc — verify `cargo build` succeeds
- [x] 2.2 Add `get_trend` handler to `spending.rs`: queries total spend and income grouped by year+month for the last 7 months (6 complete + current MTD), excluding pending, returns `{months: [{year, month, spend, income}]}` ordered oldest-first — verify `cargo build` succeeds
- [x] 2.3 Add `get_net_worth` handler to `spending.rs`: queries `SELECT SUM(balance_current) FROM accounts`, returns `{net_worth: N}` (null when all balances are null) — verify `cargo build` succeeds
- [x] 2.4 Add `get_budgets` handler to `spending.rs`: joins `budget_limits` with current-month spend per category, returns `{year, month, budgets: [{category, monthly_limit, spent, remaining}]}` — verify `cargo build` succeeds
- [x] 2.5 Add `set_budget` handler to `spending.rs`: accepts POST body `{category: String, monthly_limit: Decimal}`, validates non-negative, upserts into `budget_limits` (deletes when monthly_limit = 0), returns `{ok: true}` — verify `cargo build` succeeds
- [x] 2.6 Add `pub mod spending;` to `backend/src/routes/mod.rs` and register all 5 routes in `backend/src/main.rs`: `GET /spending/summary`, `GET /spending/trend`, `GET /spending/net-worth`, `GET /spending/budgets`, `POST /spending/budgets` — verify `cargo build` succeeds
- [x] 2.7 Re-run `cargo sqlx prepare --database-url $DATABASE_URL` from `backend/` and commit updated `.sqlx/` files

## 3. Frontend: Install Recharts

- [x] 3.1 Run `npm install recharts` in `frontend/` — verify `npm run build` passes

## 4. Frontend: NetWorthCard

- [x] 4.1 Create `frontend/src/components/NetWorthCard.tsx`: fetches `GET /spending/net-worth` on mount and when `syncKey` changes, displays net worth formatted as USD (or "—" when null), styled as a large figure card — verify TypeScript compiles

## 5. Frontend: SpendingChart

- [x] 5.1 Create `frontend/src/components/SpendingChart.tsx`: fetches `GET /spending/summary`, renders a Recharts `PieChart` donut showing top categories (Others collapsed beyond 6), displays `spend_total` and `income_total` as summary figures, includes prev/next month navigation buttons — verify TypeScript compiles

## 6. Frontend: TrendChart

- [x] 6.1 Create `frontend/src/components/TrendChart.tsx`: fetches `GET /spending/trend`, renders a Recharts `BarChart` with grouped bars (spend + income) per month, x-axis as abbreviated month names — verify TypeScript compiles

## 7. Frontend: BudgetList

- [x] 7.1 Create `frontend/src/components/BudgetList.tsx`: fetches `GET /spending/budgets`, renders each budget as a progress bar (green → yellow → red as pct increases), shows remaining amount, displays nothing when no budgets set — verify TypeScript compiles

## 8. Frontend: Wire Dashboard into page.tsx

- [x] 8.1 Import and render `NetWorthCard`, `SpendingChart`, `TrendChart`, and `BudgetList` in `frontend/src/app/page.tsx` above `TransactionsList`, each receiving `syncKey` — verify `npm run build` passes

## 9. End-to-End Verification

- [ ] 9.1 Sync transactions, verify net worth shows, category donut renders with correct totals, trend chart shows monthly bars, budget list appears empty (no budgets set yet)
- [ ] 9.2 POST a budget limit via curl, verify it appears in the UI with correct progress bar

## Workflow follow-up

- Run `openspec archive monthly-dashboard` after all tasks complete and e2e verified
- Archive or delete the superseded `spending-summary` change
