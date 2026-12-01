# Design

## Context

Greenfield Rust backend. No existing code. Must connect to Supabase Postgres and serve the Next.js frontend on port 3000. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Minimal working Axum server with shared app state (DB pool + config)
- Health check endpoint to verify deployment
- CORS + tracing middleware wired up
- Fail-fast on bad config — no silent misconfiguration

**Non-Goals:**
- Auth middleware (next change)
- Plaid routes (next change)
- Production Dockerfile / fly.io deploy (after core features work)

## Decisions

### Axum over Actix-web
Axum uses tower middleware ecosystem, composes cleanly with `axum::extract::State`, and has excellent async ergonomics. Actix-web is faster in benchmarks but its actor model adds complexity unnecessary for this workload.

### sqlx over Diesel
sqlx is async-native and works without a code generation step. Diesel's sync model requires a thread pool wrapper with Axum. sqlx compile-time query checking via `sqlx::query!` macro is opt-in — start without it, add later.

### `dotenvy` for env loading
Successor to the unmaintained `dotenv` crate. Loads `.env` at startup; production deploys set env vars directly (no `.env` file on fly.io).

### Shared state via `axum::extract::State`
Single `AppState` struct holds `sqlx::PgPool` and config. Cloned cheaply via `Arc` internally by Axum. No global statics, no `lazy_static`.

### DATABASE_URL construction
Supabase connection string format: `postgresql://postgres:[SERVICE_ROLE_KEY]@[PROJECT_REF].supabase.co:5432/postgres`. Constructed from `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` at startup — not stored as a separate env var to reduce secret sprawl.

## Risks / Trade-offs

- [sqlx connection pool to Supabase] Supabase free tier has a 60-connection limit. Pool max 5 is safe. → Set `DATABASE_MAX_CONNECTIONS=5` default.
- [No auth yet] `/health` is unauthenticated by design. All other routes will require auth (next change). → Keep surface area minimal in this scaffold.

## Migration Plan

1. `cargo init backend/` + add dependencies to `Cargo.toml`
2. Implement `main.rs` → config load → pool init → router → serve
3. Run locally, verify `GET /health` returns 200
4. Run `test-credentials.sh` equivalent against live Supabase pool
