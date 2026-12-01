# Design

## Context

Transactions are stored with a `category TEXT` column (from `personal_finance_category.primary`) and a `date DATE` column. Aggregation is a simple SQL `GROUP BY` on `category` with `SUM(amount)` filtered by year/month. No new tables needed.

## Goals / Non-Goals

**Goals:** Single endpoint, current-month default, frontend list sorted by total.

**Non-Goals:** Charts, multi-month trends, custom categories.

## Decisions

**Pure SQL aggregation — no application-layer grouping**
`SELECT category, SUM(amount) AS total FROM transactions WHERE ... GROUP BY category ORDER BY total DESC` — Postgres handles it efficiently. No intermediate data structures needed in Rust.

**Query parameters `year` and `month` with current-month default**
Handler reads optional `year` and `month` query params (integers). Missing params default to `chrono::Local::now()` month/year. Returns them in the response so the frontend knows what period it got.

**Debit-only, non-pending filter**
`WHERE amount > 0 AND pending = false AND EXTRACT(YEAR FROM date) = $1 AND EXTRACT(MONTH FROM date) = $2`

**Null category bucketed as "Other"**
Transactions with no category coalesce to `'Other'` in the query so they appear as a single row rather than being silently dropped.

## Risks / Trade-offs

No new migrations or dependencies needed. Minimal scope.
