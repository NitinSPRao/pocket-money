# Tasks

## 1. Prerequisites

- [x] 1.1 Install flyctl (`brew install flyctl`) and verify with `fly version`
- [x] 1.2 Install Vercel CLI (`npm i -g vercel`) and verify with `vercel --version`
- [x] 1.3 Authenticate fly.io: `fly auth login` and verify with `fly auth whoami`
- [x] 1.4 Authenticate Vercel: `vercel login` and verify with `vercel whoami`

## 2. Git Repository

- [x] 2.1 Initialize git repo in `/Users/nitinrao/Projects/pocket-money`, create initial commit, and verify `git log` shows commit
- [x] 2.2 Create GitHub repo `pocket-money` and push — verify repo visible at github.com

## 3. Backend Dockerfile

- [x] 3.1 Create `backend/Dockerfile` with multi-stage build (rust:1.75-slim builder → debian:bookworm-slim runtime) and verify `docker build -t pocket-money-api backend/` succeeds (once Rust code exists; placeholder ok for now)

## 4. fly.io Setup

- [x] 4.1 Create `backend/fly.toml` with app name `pocket-money-api`, region `ord` (Chicago), port 8080, and verify file is valid with `fly config validate -c backend/fly.toml`
- [x] 4.2 Create fly app: `fly apps create pocket-money-api` and verify app appears in `fly apps list`
- [x] 4.3 Push all backend secrets to fly.io from `backend/.env` and verify with `fly secrets list -a pocket-money-api`

## 5. Vercel Setup

- [x] 5.1 Link frontend to Vercel: `cd frontend && vercel link` and verify `.vercel/project.json` created
- [x] 5.2 Push frontend env vars to Vercel for production and verify with `vercel env ls`

## 6. GitHub Actions

- [x] 6.1 Create `.github/workflows/deploy.yml` that deploys backend to fly.io on push to main using `FLY_API_TOKEN` secret
- [x] 6.2 Add `FLY_API_TOKEN` to GitHub repo secrets (get token via `fly tokens create deploy`) and verify workflow runs without auth error

## 7. Verification

- [x] 7.1 Push a commit to main and verify GitHub Actions deploys backend to fly.io successfully — check `fly status -a pocket-money-api`

## Workflow follow-up

- Archive after deploy pipeline is green: `openspec archive deployment-infrastructure`
