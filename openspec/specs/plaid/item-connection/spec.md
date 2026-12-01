# Plaid Item Connection Specification

## Purpose

Manages the full lifecycle of connecting a financial institution via Plaid: generating a Link token for the frontend widget, exchanging the public token for a durable access token, and storing the item and its accounts securely in the database.

## Requirements

### Requirement: Link token endpoint
The backend SHALL expose `POST /plaid/link-token` returning a Plaid Link token the frontend uses to initialize the Plaid Link widget.

#### Scenario: Successful link token creation
- **WHEN** client sends `POST /plaid/link-token`
- **THEN** backend calls Plaid `/link/token/create`, returns `{"link_token": "<token>"}` with HTTP 200

#### Scenario: Plaid API error
- **WHEN** Plaid API returns an error during link token creation
- **THEN** backend returns HTTP 502 with `{"error": "<plaid error message>"}`

### Requirement: Public token exchange endpoint
The backend SHALL expose `POST /plaid/exchange-token` accepting a Plaid public token and exchanging it for a permanent access token.

#### Scenario: Successful token exchange
- **WHEN** client sends `POST /plaid/exchange-token` with `{"public_token": "<token>"}`
- **THEN** backend exchanges with Plaid, stores item and accounts in DB, returns HTTP 200 with `{"item_id": "<id>", "accounts": [...]}`

#### Scenario: Missing public_token field
- **WHEN** request body is missing `public_token`
- **THEN** backend returns HTTP 400 with `{"error": "public_token is required"}`

#### Scenario: Duplicate item
- **WHEN** the returned item_id already exists in `plaid_items`
- **THEN** backend updates the existing item's access token rather than inserting a duplicate

### Requirement: Access token never exposed
The Plaid access token SHALL never be returned to the frontend or appear in response bodies or logs.

#### Scenario: Token exchange response
- **WHEN** `POST /plaid/exchange-token` succeeds
- **THEN** response body contains no `access_token` field

#### Scenario: Access token logging
- **WHEN** any log statement is emitted during the token exchange flow
- **THEN** no log line contains the access token value

### Requirement: Plaid item stored in database
On successful token exchange the backend SHALL persist a row in `plaid_items` with the access token, item_id, and institution name.

#### Scenario: New item persisted
- **WHEN** `POST /plaid/exchange-token` succeeds with a new item_id
- **THEN** a row exists in `plaid_items` with `item_id`, `access_token`, and `institution_name`

### Requirement: Accounts fetched and stored after linking
After storing the item the backend SHALL call Plaid `/accounts/get` and persist all returned accounts in the `accounts` table.

#### Scenario: Accounts stored
- **WHEN** `POST /plaid/exchange-token` succeeds
- **THEN** all accounts for the item are upserted into `accounts` with `account_id`, `item_id`, `name`, `type`, `subtype`, and `mask`
