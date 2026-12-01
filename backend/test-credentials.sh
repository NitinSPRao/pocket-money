#!/bin/bash
set -a
source "$(dirname "$0")/.env"
set +a

echo "=== Testing Plaid Sandbox ==="
PLAID_RESPONSE=$(curl -s -X POST "https://sandbox.plaid.com/institutions/get" \
  -H "Content-Type: application/json" \
  -d "{
    \"client_id\": \"$PLAID_CLIENT_ID\",
    \"secret\": \"$PLAID_SANDBOX_SECRET\",
    \"count\": 1,
    \"offset\": 0,
    \"country_codes\": [\"US\"]
  }")

if echo "$PLAID_RESPONSE" | grep -q '"institutions"'; then
  echo "✓ Plaid sandbox credentials valid"
else
  echo "✗ Plaid failed:"
  echo "$PLAID_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$PLAID_RESPONSE"
fi

echo ""
echo "=== Testing Supabase ==="
SUPA_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" \
  "$SUPABASE_URL/rest/v1/" \
  -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY")

if [ "$SUPA_RESPONSE" = "200" ]; then
  echo "✓ Supabase credentials valid"
else
  echo "✗ Supabase returned HTTP $SUPA_RESPONSE"
fi
