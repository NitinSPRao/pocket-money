# Design

## Context

Plaid's `/accounts/get` response already returns a `balances` object per account with `current`, `available`, and `limit` fields. The existing `PlaidAccount` Rust struct and `accounts` DB table don't capture it. The `sync_transactions` route handler contains the sync logic inline — a background task needs to call the same logic without going through HTTP.

## Goals / Non-Goals

**Goals:**
- Store and display `balance_current` per account
- Background sync every 30 min with no user action
- fly.io machine stays up permanently

**Non-Goals:**
- Available balance or credit limit
- Configurable interval
- Balance history

## Decisions

**Extend `PlaidAccount` with a `balances` field**
Add `balances: Option<AccountBalances>` with `current: Option<f64>` to `PlaidAccount`. Optional because some account types (investment, loan) may omit it. Store `balances.current` as `balance_current NUMERIC(12,2)` on `accounts` (nullable).

**Extract sync logic into a shared async function**
Move the core per-item sync logic from `routes/transactions.rs` into a free function `sync_all(db: &PgPool, plaid: &PlaidClient)` in a new `backend/src/sync.rs` module. The HTTP handler `POST /transactions/sync` and the background task both call it. This avoids duplicating the transaction upsert/delete loop.

**Balance refresh integrated into `sync_all`**
`sync_all` calls `get_accounts` per item to refresh balances as part of each sync cycle, then runs transaction sync. One function call refreshes everything. A standalone `POST /accounts/refresh-balances` endpoint also calls `sync_all` for immediate manual refresh.

**Background task: tokio::spawn + sleep loop in main.rs**
```rust
tokio::spawn(async move {
    loop {
        tokio::time::sleep(Duration::from_secs(1800)).await;
        if let Err(e) = sync::sync_all(&db_clone, &plaid_clone).await {
            tracing::error!("Background sync error: {:?}", e);
        }
    }
});
```
Errors are logged, never panic. The task sleeps first so the first sync fires 30 min after startup (avoids a burst at boot).

**fly.toml: `auto_stop_machines = "off"`, `min_machines_running = 1`**
Keeps one machine always running. The shared-cpu-1x/256mb instance costs ~$2.20/month — acceptable for personal use. This is the only change to fly.toml.

**Remove manual "Sync Transactions" button**
Auto-sync makes it redundant. Cleaner UI without it.

## Risks / Trade-offs

**Always-on machine cost**: ~$2.20/month on the smallest fly.io VM. Documented in proposal out-of-scope section.

**Balance staleness**: Balances refresh only on each 30-min cycle, not in real time. Acceptable for personal budget use.

**First sync delay**: Background task sleeps before first fire, so balances are only fresh after 30 min post-deploy. The `POST /accounts/refresh-balances` endpoint exists for immediate manual refresh if needed.
