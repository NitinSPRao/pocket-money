# Design

## Context

Two services to deploy: Rust/Axum backend and Next.js frontend. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Backend on fly.io with secrets injected via fly CLI
- Frontend on Vercel with env vars set via vercel CLI
- GitHub Actions deploys both on push to main

**Non-Goals:**
- Custom domain / TLS setup (do after app works)
- Staging environment (single env for personal app)
- Database migrations in CI (handled separately)

## Decisions

### fly.io for Rust backend
Accepts Dockerfiles natively, free allowance covers a personal app, secrets management is first-class. Railway and Render are alternatives but fly.io has better Rust community support.

### Multi-stage Dockerfile
Stage 1: `rust:1.75-slim` builder — compiles release binary. Stage 2: `debian:bookworm-slim` runtime — copies only the binary. Final image ~80MB vs ~1.5GB single-stage. Required for fly.io free tier disk limits.

### Vercel for Next.js
Zero-config Next.js deploy. Automatic preview URLs per branch. Free tier fits a personal app.

### GitHub Actions deploy workflow
- On push to `main`: build + test Rust → deploy to fly.io, then Vercel auto-deploys from git integration.
- fly.io deploy uses `FLY_API_TOKEN` secret in GitHub.

## Risks / Trade-offs

- [fly.io free tier] 3 shared-cpu-1x 256MB VMs free. Rust binary at idle uses ~10MB RAM — well within limits. → No action needed.
- [Cold starts] fly.io may scale to zero on free tier (machines v2). First request after idle ~1-2s delay. → Acceptable for personal app; can pin machine awake if needed.
- [Vercel env vars] Must be set manually in Vercel dashboard or via CLI — not in git. → Document in tasks.
