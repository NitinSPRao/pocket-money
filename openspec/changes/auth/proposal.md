# Proposal

## Why

The app is deployed publicly on the internet with no access control. All financial data — account balances, transactions, spending summaries — is readable by anyone who discovers the backend URL. Adding Google OAuth via NextAuth.js (Auth.js v5) restricts the UI to a single whitelisted email, and a shared API secret prevents direct backend access from outside the frontend.

## What Changes

- Install and configure Auth.js v5 (NextAuth) with Google OAuth provider on the frontend
- Add Next.js middleware to protect all routes — unauthenticated visitors are redirected to a sign-in page
- Restrict sessions to a single whitelisted email address (`nitinsprao@gmail.com`)
- Frontend passes a shared `X-API-Secret` header on every request to the backend
- Backend adds Axum middleware that validates `X-API-Secret` on all routes except `GET /health`
- Add `API_SECRET` to backend fly.io secrets and `NEXT_PUBLIC_API_SECRET` (or server-side env) to Vercel

## Capabilities

### New Capabilities

- `auth/google-oauth`: The frontend requires a valid Google OAuth session before rendering any page. Unauthenticated requests redirect to `/api/auth/signin`. Only the whitelisted email may authenticate.
- `auth/api-secret`: The backend rejects requests that do not carry the correct `X-API-Secret` header, returning HTTP 401. The `/health` endpoint is exempt.

### Modified Capabilities

None — no existing spec-level behavior changes. All existing routes gain the secret requirement as a cross-cutting constraint.

## Impact

- **Frontend**: Auth.js v5 package; `auth.ts` config; `middleware.ts`; sign-in page; session provider wrapper in `layout.tsx`; `X-API-Secret` header added to all `fetch` calls
- **Backend**: New `api_secret` Axum middleware layer in `main.rs`; `API_SECRET` added to `Config`
- **Env vars**: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` on Vercel; `API_SECRET` on fly.io and Vercel (frontend reads it server-side)
- **Google Cloud Console**: OAuth 2.0 credentials needed with Vercel redirect URI
