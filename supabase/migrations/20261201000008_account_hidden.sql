ALTER TABLE accounts ADD COLUMN IF NOT EXISTS hidden BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE accounts SET hidden = TRUE
WHERE LOWER(name) LIKE '%restricted stock%'
   OR LOWER(name) LIKE '%espp%'
   OR subtype = 'stock plan';
