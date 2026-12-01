# Tasks

## 1. Backend Route

- [ ] 1.1 Create `backend/src/routes/spending.rs` with `GET /spending/summary` handler: accepts optional `year`/`month` query params (default to current month), queries `SELECT COALESCE(category, 'Other'), SUM(amount) FROM transactions WHERE amount > 0 AND pending = false AND EXTRACT(YEAR FROM date) = $1 AND EXTRACT(MONTH FROM date) = $2 GROUP BY 1 ORDER BY 2 DESC`, returns `{"year": N, "month": N, "categories": [{"category": "...", "total": N}]}` — verify `cargo build` succeeds
- [ ] 1.2 Add `pub mod spending` to `backend/src/routes/mod.rs`, register `GET /spending/summary` in `backend/src/main.rs` — verify `cargo build` succeeds

## 2. Frontend Component

- [ ] 2.1 Create `frontend/src/components/SpendingSummary.tsx` — fetches `GET /spending/summary` on mount and when `syncKey` changes, renders category rows (name + USD amount) sorted by total, shows nothing when empty — verify TypeScript compiles
- [ ] 2.2 Import and render `SpendingSummary` in `frontend/src/app/page.tsx` above `TransactionsList`, passing `syncKey` — verify `npm run build` passes

## 3. End-to-End Verification

- [ ] 3.1 Sync transactions, verify spending summary appears above the transaction feed with correct category totals for the current month

## Workflow follow-up

- Run `openspec archive spending-summary` after all tasks complete and e2e verified
