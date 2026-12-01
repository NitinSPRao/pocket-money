# Design

## Context

See proposal.md — Why. Frontend is Next.js 16 App Router with no existing auth. Backend is Rust/Axum with no middleware. All fetch calls are made directly from client components using `NEXT_PUBLIC_API_URL`.

## Goals / Non-Goals

**Goals**: Block unauthenticated UI access; block unauthenticated backend access; zero change to any existing route handler logic.

**Non-Goals**: Multi-user support; role-based permissions; session storage in DB; rate limiting.

## Decisions

### Auth.js v5 (NextAuth) with Google provider

Auth.js v5 is the stable release for Next.js App Router. It handles the OAuth flow, session cookies, and CSRF automatically. Alternative (Clerk) adds a managed dependency and monthly cost. Auth.js is self-hosted and free.

### API secret: `NEXT_PUBLIC_` vs server-side

`NEXT_PUBLIC_` variables are embedded in the client bundle — visible to anyone who inspects the JS. The API secret must NOT use `NEXT_PUBLIC_`. Instead:
- Create a Next.js Route Handler (`/api/proxy/[...path]/route.ts`) that forwards all backend requests server-side, adding the secret header there.
- Client components call `/api/proxy/...` instead of the backend directly.
- The secret never reaches the browser.

This is the key architectural change: all backend fetch calls are proxied through Next.js API routes.

### Backend middleware: tower `from_fn`

Axum supports `axum::middleware::from_fn` for async middleware. The secret validation layer reads the `X-API-Secret` header, compares it to `config.api_secret` using constant-time comparison (`subtle::ConstantTimeEq` or `==` on a fixed-length hash — acceptable since the secret is long and random), and short-circuits with 401 on mismatch. Applied to the whole router except `/health` via route nesting.

### Allowed email: callback check

Auth.js v5 supports a `signIn` callback that receives the user's email. Return `false` to reject. The allowed email is read from `ALLOWED_EMAIL` env var on the Next.js server.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `AUTH_SECRET` | Vercel | Signs Auth.js session cookies (generate with `openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID` | Vercel | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Vercel | Google OAuth client secret |
| `ALLOWED_EMAIL` | Vercel | Whitelisted email address |
| `API_SECRET` | fly.io + Vercel (server-only) | Shared secret for backend auth header |

### Google Cloud Console setup

Required before implementation:
1. Create OAuth 2.0 credentials (Web Application type)
2. Add authorized redirect URI: `https://pocket-money-three-puce.vercel.app/api/auth/callback/google`
3. Add `http://localhost:3000/api/auth/callback/google` for local dev

## Architecture After Change

```
Browser → Next.js middleware (auth check) → page.tsx
                                           ↓
                                   /api/proxy/[...path]
                                           ↓ (adds X-API-Secret)
                                   Axum backend (validates header)
```

## Proxy Route Design

`frontend/src/app/api/proxy/[...path]/route.ts` handles GET and POST:
- Reads `API_SECRET` from `process.env.API_SECRET` (server-side only)
- Forwards path + query string to `BACKEND_URL` (server-side env, not `NEXT_PUBLIC_`)
- Copies request body for POST/PUT
- Returns backend response as-is

All existing client components replace `NEXT_PUBLIC_API_URL` with `/api/proxy`.
