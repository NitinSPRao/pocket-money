CREATE TABLE IF NOT EXISTS budget_limits (
  category TEXT PRIMARY KEY,
  monthly_limit NUMERIC(12,2) NOT NULL CHECK (monthly_limit >= 0)
);
