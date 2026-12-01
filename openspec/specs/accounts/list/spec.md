# Accounts List Specification

## Purpose

Retrieves the list of connected financial accounts from the database for display in the frontend.

## Requirements

### Requirement: Accounts list endpoint
The backend SHALL expose `GET /accounts` returning all accounts stored in the database.

#### Scenario: Accounts exist
- **WHEN** client sends `GET /accounts` and accounts are stored
- **THEN** backend returns HTTP 200 with `{"accounts": [{account_id, name, type, subtype, mask, institution_name}]}`

#### Scenario: No accounts linked
- **WHEN** client sends `GET /accounts` and no accounts are stored
- **THEN** backend returns HTTP 200 with `{"accounts": []}`

### Requirement: Access tokens excluded from accounts response
The accounts response SHALL contain no Plaid access tokens or item-level secrets.

#### Scenario: Response shape
- **WHEN** `GET /accounts` is called
- **THEN** response body contains no `access_token` field in any object

### Requirement: Frontend displays connected accounts
The frontend SHALL show a list of connected accounts fetched from `GET /accounts` and a button to connect a new account via Plaid Link.

#### Scenario: Accounts displayed
- **WHEN** user views the main page and accounts exist
- **THEN** each account shows institution name, account name, type, and masked account number

#### Scenario: Empty state
- **WHEN** user views the main page and no accounts are linked
- **THEN** a "Connect Account" button is displayed with no account list

#### Scenario: Connect Account flow
- **WHEN** user clicks "Connect Account"
- **THEN** Plaid Link widget opens, user completes linking, accounts list refreshes automatically
