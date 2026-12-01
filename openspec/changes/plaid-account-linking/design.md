# Design

## Context

Backend has Config (Plaid credentials), AppState (PgPool), AppError, and a working Axum router. No Plaid client or DB tables exist yet. Frontend is a bare Next.js 16 app with the design system wired up. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Minimal Plaid HTTP client in Rust using `reqwest`
- Two new backend routes: `/plaid/link-token`, `/plaid/exchange-token`
- One new backend route: `/accounts`
- DB migrations for `plaid_items` and `accounts`
- Frontend: `react-plaid-link` button + accounts list on homepage

**Non-Goals:**
- Transaction sync (next change)
- Webhook handling
- Access token encryption at rest (acceptable for personal app v1; noted as future hardening)
- Multi-user support

## Decisions

### Plaid API calls via reqwest (no SDK)
No official Rust Plaid SDK exists. `reqwest` with `serde_json` is the lightest path. Plaid REST API is straightforward JSON — link token creation and token exchange are two calls. Alternative: use the `plaid` crate on crates.io — last updated 2021, not maintained. Ruled out.

### Plaid client as a struct in `src/plaid/`
`PlaidClient` holds `client_id`, `secret`, `env` ("sandbox"/"development"/"production") and an `Arc<reqwest::Client>`. Added to `AppState`. Methods: `create_link_token()`, `exchange_public_token()`, `get_accounts()`.

### Database schema
```sql
CREATE TABLE plaid_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id     TEXT UNIQUE NOT NULL,
  access_token TEXT NOT NULL,
  institution_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE accounts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id  TEXT UNIQUE NOT NULL,
  item_id     TEXT NOT NULL REFERENCES plaid_items(item_id),
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,
  subtype     TEXT,
  mask        TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);
```

### Migrations via SQL files + sqlx migrate
`supabase/migrations/` holds numbered `.sql` files. Applied with `sqlx migrate run` before server start in development. In production (fly.io), run as a pre-deploy step.

### Frontend: react-plaid-link
`usePlaidLink` hook manages the Link widget lifecycle. Flow:
1. Component mounts → fetch `POST /plaid/link-token` from backend → get `link_token`
2. User clicks "Connect Account" → `open()` from `usePlaidLink`
3. On success callback → `POST /plaid/exchange-token` with `public_token`
4. Refetch accounts list

### CORS for production
`fly.toml` sets `CORS_ORIGIN` env var to Vercel frontend URL. Backend reads it and adds to allowed origins alongside `localhost:3000`.

## Risks / Trade-offs

- [Access token plaintext in DB] For a personal app this is acceptable v1. Future: encrypt with a key stored in fly.io secrets. → Noted; not blocking.
- [reqwest blocking Tokio runtime] Use `reqwest` with `tokio` feature already in Cargo.toml. → No issue.
- [Plaid sandbox vs production] `PLAID_ENV` controls the base URL. Sandbox tokens only work against sandbox API. → Config already has both secrets; correct one selected at runtime.

## Migration Plan

1. Write SQL migrations in `supabase/migrations/`
2. Apply via `sqlx migrate run` locally
3. Add `PlaidClient` to backend, wire into `AppState`
4. Add backend routes
5. Add frontend component
6. Test end-to-end in Plaid sandbox
