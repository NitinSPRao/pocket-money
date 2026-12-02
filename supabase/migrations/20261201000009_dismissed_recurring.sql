CREATE TABLE IF NOT EXISTS dismissed_recurring (
    name         TEXT        PRIMARY KEY,
    dismissed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
