# API Secret Specification (Delta)

## Purpose

Prevents direct access to the backend API from outside the authenticated frontend. All protected endpoints require a shared secret header.

## ADDED Requirements

### Requirement: Secret header required on all protected routes

Every backend route except `GET /health` requires an `X-API-Secret` request header whose value matches the configured `API_SECRET` environment variable. Requests missing the header or carrying an incorrect value receive HTTP 401 with body `{"error": "unauthorized"}`. No financial data is returned.

#### Scenario: Valid secret

A request with the correct `X-API-Secret` value is processed normally.

#### Scenario: Missing header

A request with no `X-API-Secret` header receives HTTP 401.

#### Scenario: Wrong secret value

A request with an incorrect `X-API-Secret` value receives HTTP 401. The response does not reveal whether the header was present.

#### Scenario: Health endpoint exempt

`GET /health` does not require the header and returns its normal response regardless.

### Requirement: Frontend always sends the secret

The frontend includes the `X-API-Secret` header on every fetch call to the backend. The secret is read from a server-side environment variable (`API_SECRET`) and injected at build time or via a Next.js server component / API route so it is never exposed in client-side JavaScript bundles.
