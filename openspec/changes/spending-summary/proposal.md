# Proposal

## Why

A raw transaction list doesn't answer "how am I spending?" — the core budget-tracking question. A spending summary turns transactions into actionable insight: how much went to Food & Drink, Shopping, Travel, etc. this month.

## What Changes

- New `GET /spending/summary` backend endpoint: aggregates stored transactions by category and month, returns totals
- New `SpendingSummary` frontend component: displays category totals for the current month as a simple sorted list above the transaction feed

## Capabilities

### New Capabilities

- **Spending summary**: Aggregates transactions by category for a given month and returns ranked totals so the user can see where money is going.

## Out of Scope

- Multi-month trend charts
- Budget limits or alerts
- Custom category mapping
- Income vs. expense separation (debits only for now)
