CREATE TABLE IF NOT EXISTS plaid_items (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id          TEXT UNIQUE NOT NULL,
  access_token     TEXT NOT NULL,
  institution_name TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE plaid_items ENABLE ROW LEVEL SECURITY;
