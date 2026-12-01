# Proposal

## Why

Deployment config should be established before features are built so every future change is immediately deployable. Setting up fly.io and Vercel now means no deployment surprises later.

## What Changes

- Add `backend/Dockerfile` (multi-stage Rust build)
- Add `backend/fly.toml` (fly.io app config)
- Add `.github/workflows/deploy.yml` (CI: test + deploy on push to main)
- Create fly.io app `pocket-money-api` and push all secrets
- Link frontend to Vercel project and push env vars
- Add `frontend/vercel.json` with build config

## Capabilities

### New Capabilities

(none — pure infrastructure/tooling, skip_specs: true)

### Modified Capabilities

(none)

## Impact

- Rust backend deploys to fly.io on push to main
- Next.js frontend deploys to Vercel on push to main
- Secrets stored in fly.io and Vercel dashboards — never in git
