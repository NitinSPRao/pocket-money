# Spec Delta

## Purpose

Keeps account balances and transactions current without user action by running a background sync on a fixed interval.

## ADDED Requirements

### Requirement: Background sync runs on a fixed interval
The backend SHALL run a background task that refreshes balances and syncs transactions for all linked items every 30 minutes while the process is running.

#### Scenario: Sync fires on schedule
- **WHEN** 30 minutes have elapsed since the last sync
- **THEN** the backend refreshes balances and syncs transactions for all linked items

#### Scenario: No items linked
- **WHEN** the background sync fires and no items are linked
- **THEN** the task completes silently with no errors

#### Scenario: Sync error does not crash the process
- **WHEN** an error occurs during a background sync cycle (e.g. Plaid API error)
- **THEN** the error is logged and the background task continues to the next interval without panicking

### Requirement: Machine stays running to support background sync
The fly.io deployment SHALL be configured to keep at least one machine running at all times so the background sync task is never interrupted by idle shutdown.

#### Scenario: Machine always available
- **WHEN** no HTTP requests are in flight
- **THEN** the fly.io machine remains running and the background sync task continues executing
