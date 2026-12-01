# Google OAuth Specification (Delta)

## Purpose

Restricts frontend access to a single authenticated Google account. Unauthenticated visitors cannot view any financial data.

## ADDED Requirements

### Requirement: Authenticated access only

Every page of the frontend application requires a valid session. Any request without a valid session is redirected to the sign-in page before any financial data is fetched or rendered.

#### Scenario: Unauthenticated visit

A visitor who has not signed in and navigates to `/` is redirected to the sign-in page. No financial data is fetched or rendered.

#### Scenario: Authenticated visit

A visitor who has signed in with the whitelisted Google account is served the full application.

#### Scenario: Wrong Google account

A visitor who signs in with a Google account other than the whitelisted email is denied access and shown an error. No session is created.

#### Scenario: Sign-out

A signed-in user can sign out, after which subsequent navigation redirects to the sign-in page.

### Requirement: Single whitelisted email

Only one email address is permitted to authenticate. The whitelisted address is configured via an environment variable (`ALLOWED_EMAIL`). Any other Google account is rejected at the callback stage before a session is established.
