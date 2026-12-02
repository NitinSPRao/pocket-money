ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS custom_name     TEXT,
    ADD COLUMN IF NOT EXISTS custom_category TEXT;
