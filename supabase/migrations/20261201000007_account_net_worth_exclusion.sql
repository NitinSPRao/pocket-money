ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS excluded_from_net_worth BOOLEAN NOT NULL DEFAULT FALSE;

-- Auto-exclude unvested RSU/stock plan accounts
UPDATE accounts
SET excluded_from_net_worth = TRUE
WHERE subtype = 'stock plan'
   OR LOWER(name) LIKE '%restricted stock%'
   OR LOWER(name) LIKE '%restricted%';
