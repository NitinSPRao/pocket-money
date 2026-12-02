# Tasks

## 1. Google Cloud Console

- [x] 1.1 Create OAuth 2.0 credentials in Google Cloud Console (Web Application): add redirect URIs `https://pocket-money-three-puce.vercel.app/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google` — save Client ID and Client Secret

## 2. Backend: API secret middleware

- [x] 2.1 Add `api_secret: String` field to `Config` in `backend/src/config.rs`, read from required `API_SECRET` env var — verify `cargo build` succeeds
- [x] 2.2 Add `AppState` access to `api_secret` and implement Axum middleware `validate_api_secret` in `backend/src/main.rs`: reads `X-API-Secret` header, compares to `config.api_secret`, returns 401 JSON on mismatch — verify `cargo build` succeeds
- [x] 2.3 Nest all routes except `GET /health` under the middleware using `.route_layer(axum::middleware::from_fn_with_state(state.clone(), validate_api_secret))` — verify `cargo build` succeeds
- [x] 2.4 Set `API_SECRET` fly.io secret: `fly secrets set API_SECRET="$(openssl rand -base64 32)" -a pocket-money-api` — save the generated value for Vercel

## 3. Frontend: Auth.js v5

- [x] 3.1 Run `npm install next-auth@beta` in `frontend/` — verify `npm run build` passes
- [x] 3.2 Create `frontend/src/auth.ts`: configure Auth.js with Google provider, `signIn` callback that rejects emails not matching `process.env.ALLOWED_EMAIL`, and `trustHost: true` — verify TypeScript compiles
- [x] 3.3 Create `frontend/src/middleware.ts`: export Auth.js middleware with `config.matcher` covering all paths except `/_next`, `/api/auth`, and static files — verify TypeScript compiles
- [x] 3.4 Create `frontend/src/app/api/auth/[...nextauth]/route.ts`: export `{ GET, POST }` handlers from `auth.ts` — verify TypeScript compiles
- [x] 3.5 Create `frontend/src/app/signin/page.tsx`: simple sign-in page with a "Sign in with Google" button calling `signIn("google")` — verify TypeScript compiles
- [x] 3.6 Wrap `<html>` in `frontend/src/app/layout.tsx` with `<SessionProvider>` from `next-auth/react` — verify `npm run build` passes

## 4. Frontend: Proxy route

- [x] 4.1 Create `frontend/src/app/api/proxy/[...path]/route.ts`: reads `process.env.API_SECRET` and `process.env.BACKEND_URL` (server-side), forwards GET/POST requests to backend with `X-API-Secret` header, streams response back — verify TypeScript compiles
- [x] 4.2 Replace `NEXT_PUBLIC_API_URL` with `/api/proxy` in all frontend components: `AccountsList.tsx`, `PlaidLink.tsx`, `TransactionsList.tsx`, `NetWorthCard.tsx`, `SpendingChart.tsx`, `TrendChart.tsx`, `BudgetList.tsx`, and `page.tsx` — verify `npm run build` passes

## 5. Environment variables

- [x] 5.1 Add to Vercel project environment variables (Production + Preview + Development): `AUTH_SECRET` (run `openssl rand -base64 32`), `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAIL=nitinsprao@gmail.com`, `API_SECRET` (same value set in fly.io), `BACKEND_URL=https://pocket-money-api.fly.dev` — also remove `NEXT_PUBLIC_API_URL`
- [x] 5.2 Add to `frontend/.env.local` for local dev: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAIL=nitinsprao@gmail.com`, `API_SECRET`, `BACKEND_URL=http://localhost:8080`
- [x] 5.3 Add `API_SECRET` to `backend/.env` for local dev

## 6. End-to-End Verification

- [ ] 6.1 Deploy, visit app URL unauthenticated — verify redirect to sign-in page
- [ ] 6.2 Sign in with whitelisted Google account — verify full app loads with data
- [ ] 6.3 Curl backend directly without header — verify 401 returned
- [ ] 6.4 Curl backend with correct `X-API-Secret` — verify data returned

## Workflow follow-up

- Run `openspec archive auth` after all tasks complete and e2e verified
