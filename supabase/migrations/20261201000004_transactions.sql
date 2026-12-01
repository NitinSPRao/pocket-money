CREATE TABLE IF NOT EXISTS transactions (
  transaction_id TEXT PRIMARY KEY,
  account_id     TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
  amount         NUMERIC(12,2) NOT NULL,
  date           DATE NOT NULL,
  name           TEXT NOT NULL,
  category       TEXT,
  pending        BOOLEAN NOT NULL DEFAULT false,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
