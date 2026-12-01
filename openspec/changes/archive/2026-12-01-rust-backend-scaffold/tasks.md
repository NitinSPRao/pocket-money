# Tasks

## 1. Rust Project Init

- [x] 1.1 Run `cargo init backend --name pocket-money-api` and verify `backend/src/main.rs` and `backend/Cargo.toml` exist
- [x] 1.2 Add dependencies to `Cargo.toml` (axum, tokio, sqlx, dotenvy, serde, tower-http, tracing, tracing-subscriber, anyhow) and verify `cargo build` succeeds

## 2. Config & Environment

- [x] 2.1 Implement `Config` struct that reads all required env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PLAID_CLIENT_ID, PLAID_SANDBOX_SECRET, PLAID_PRODUCTION_SECRET, PLAID_ENV, PORT) and verify server exits with descriptive error when any required var is missing
- [x] 2.2 Construct `DATABASE_URL` from SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY and verify the connection string format matches Supabase's expected postgresql:// format

## 3. Database Connection Pool

- [x] 3.1 Initialize `sqlx::PgPool` from `DATABASE_URL` with max connections from `DATABASE_MAX_CONNECTIONS` (default 5) and verify pool creation fails fast with a descriptive error when Supabase is unreachable
- [x] 3.2 Add pool to `AppState` struct and verify handlers can extract it via `axum::extract::State<AppState>`

## 4. Server & Middleware

- [x] 4.1 Wire up `tower_http::cors::CorsLayer` allowing `http://localhost:3000` origin and verify OPTIONS preflight returns correct CORS headers and 200
- [x] 4.2 Wire up `tower_http::trace::TraceLayer` and verify each request emits a log line with method, path, status, and latency
- [x] 4.3 Add global 404 fallback handler returning `{"error": "not found"}` and verify unknown routes return HTTP 404 JSON

## 5. Health Check Endpoint

- [x] 5.1 Implement `GET /health` handler returning `{"status": "ok"}` with HTTP 200 and verify with `curl http://localhost:8080/health`

## 6. Error Handling

- [x] 6.1 Implement `AppError` type that implements `axum::response::IntoResponse` and returns `{"error": "<message>"}` JSON for all error variants and verify a handler returning `AppError` produces correct JSON shape

## 7. Integration Verification

- [x] 7.1 Start server with valid `.env`, hit `GET /health`, confirm 200 response, check logs show trace line, confirm DB pool connected — all in one local run

## Workflow follow-up

- Archive the change once all tasks are complete: `openspec archive rust-backend-scaffold`
