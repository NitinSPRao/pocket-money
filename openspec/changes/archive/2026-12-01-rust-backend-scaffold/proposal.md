# Proposal

## Why

Pocket Money needs a Rust + Axum backend to serve as the secure intermediary between the Next.js frontend and both Plaid and Supabase. No backend exists yet — this scaffold establishes the foundation all future features build on.

## What Changes

- Initialize Rust workspace with `cargo init` in `backend/`
- Add Axum, tokio, sqlx, dotenvy, serde, tower-http dependencies
- Implement server entry point with environment config loading
- Set up Postgres connection pool to Supabase via sqlx
- Add CORS middleware configured for `localhost:3000`
- Add structured error handling type (`AppError`)
- Add health check endpoint (`GET /health`)
- Add request tracing via `tracing` + `tracing-subscriber`

## Capabilities

### New Capabilities

- `server/foundation`: Axum HTTP server with CORS, tracing, error handling, and environment config loading
- `db/connection`: Supabase Postgres connection pool available to all route handlers via shared app state

### Modified Capabilities

(none — greenfield)

## Impact

- Creates `backend/` Rust project from scratch
- All future backend features depend on this scaffold
- Requires `DATABASE_URL` derived from `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in `.env`
- Rust toolchain (1.75+) must be installed
