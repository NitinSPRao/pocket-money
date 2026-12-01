# server/foundation Specification

## Purpose

Provides the core HTTP server runtime for Pocket Money's backend: startup, CORS, request tracing, structured error responses, and environment configuration loading.

## Requirements

### Requirement: Server starts on configured port
The server SHALL read PORT from environment (default 8080) and begin accepting HTTP connections on startup.

#### Scenario: Default port startup
- **WHEN** PORT is not set in environment
- **THEN** server listens on port 8080

#### Scenario: Custom port startup
- **WHEN** PORT=9000 is set in environment
- **THEN** server listens on port 9000

### Requirement: Health check endpoint
The server SHALL expose `GET /health` returning HTTP 200 with a JSON body indicating the service is live.

#### Scenario: Health check responds
- **WHEN** client sends `GET /health`
- **THEN** server responds HTTP 200 with `{"status": "ok"}`

### Requirement: CORS allows frontend origin
The server SHALL allow cross-origin requests from `http://localhost:3000` in development.

#### Scenario: Preflight from frontend
- **WHEN** browser sends OPTIONS preflight from `http://localhost:3000`
- **THEN** server responds with appropriate CORS headers and HTTP 200

#### Scenario: Request from disallowed origin
- **WHEN** request arrives from an origin not in the allowed list
- **THEN** server rejects with HTTP 403

### Requirement: Structured error responses
The server SHALL return all errors as JSON with a consistent shape rather than plain text.

#### Scenario: Route not found
- **WHEN** client requests a path that has no handler
- **THEN** server responds HTTP 404 with `{"error": "not found"}`

#### Scenario: Internal server error
- **WHEN** a handler returns an unrecoverable error
- **THEN** server responds HTTP 500 with `{"error": "<message>"}` and logs the error with full context

### Requirement: Environment config loaded at startup
The server SHALL load all required environment variables from `.env` at startup and fail fast if any required variable is missing.

#### Scenario: Missing required variable
- **WHEN** a required env var (e.g. SUPABASE_URL) is absent
- **THEN** server exits with a descriptive error message before accepting any connections

#### Scenario: All variables present
- **WHEN** all required env vars are present
- **THEN** server starts successfully and config is available to all handlers

### Requirement: Request tracing
The server SHALL emit structured trace logs for every request including method, path, status code, and duration.

#### Scenario: Successful request logged
- **WHEN** any HTTP request completes
- **THEN** a log line is emitted with method, path, response status, and latency
