# db/connection Specification

## Purpose

Manages a Postgres connection pool to Supabase, shared across all route handlers via application state.

## Requirements

### Requirement: Connection pool established at startup
The server SHALL create a Postgres connection pool using `DATABASE_URL` before accepting requests.

#### Scenario: Valid connection string
- **WHEN** DATABASE_URL is set and Supabase is reachable
- **THEN** pool is created and server starts accepting requests

#### Scenario: Invalid or unreachable database
- **WHEN** DATABASE_URL is malformed or Supabase is unreachable at startup
- **THEN** server exits with a descriptive error before accepting connections

### Requirement: Pool available to all handlers
The connection pool SHALL be accessible to every route handler without being re-created per request.

#### Scenario: Handler acquires connection
- **WHEN** a route handler needs to query the database
- **THEN** it acquires a connection from the shared pool without constructing a new pool

### Requirement: Connection pool size is configurable
The pool SHALL respect a max connection count from environment config, defaulting to 5.

#### Scenario: Default pool size
- **WHEN** DATABASE_MAX_CONNECTIONS is not set
- **THEN** pool allows up to 5 concurrent connections

#### Scenario: Custom pool size
- **WHEN** DATABASE_MAX_CONNECTIONS=10 is set
- **THEN** pool allows up to 10 concurrent connections
