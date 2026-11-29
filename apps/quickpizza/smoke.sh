#!/usr/bin/env bash
# Nine calls that prove QuickPizza answers the way API_CHEATSHEET.md says.
# Usage: ./smoke.sh [base url]      default http://localhost:3333
set -u
BASE="${1:-http://localhost:3333}"
TOKEN="abcdef0123456789"        # the built-in demo user's token; it is public, not a secret
JSON="Content-Type: application/json"
fail=0

# expect <wanted status> <label> <curl args...>
expect() {
  local want="$1" label="$2"; shift 2
  local got
  got=$(curl -s -o /tmp/qp_smoke_body -w '%{http_code}' "$@")
  if [ "$got" = "$want" ]; then
    echo "PASS  $got  $label"
  else
    echo "FAIL  $got (wanted $want)  $label"; head -c 200 /tmp/qp_smoke_body; echo; fail=1
  fi
}

expect 200 "GET  /ready"                          "$BASE/ready"
expect 200 "GET  /api/quotes (public)"            "$BASE/api/quotes"
expect 401 "GET  /api/doughs without a token"     "$BASE/api/doughs"
expect 200 "GET  /api/doughs with the token"      -H "Authorization: Token $TOKEN" "$BASE/api/doughs"
expect 200 "POST /api/pizza"                      -X POST -H "Authorization: Token $TOKEN" -H "$JSON" \
           -d '{"maxCaloriesPerSlice":1000,"mustBeVegetarian":false,"excludedIngredients":[],"excludedTools":[],"maxNumberOfToppings":5,"minNumberOfToppings":2}' "$BASE/api/pizza"
USER="smoke$(date +%s)$RANDOM"
expect 201 "POST /api/users (register $USER)"     -X POST -H "$JSON" -d "{\"username\":\"$USER\",\"password\":\"secret123\"}" "$BASE/api/users"
expect 200 "POST /api/users/token/login"          -X POST -H "$JSON" -d "{\"username\":\"$USER\",\"password\":\"secret123\"}" "$BASE/api/users/token/login"
NEWTOKEN=$(sed -E 's/.*"token":"([^"]+)".*/\1/' /tmp/qp_smoke_body)
expect 201 "POST /api/ratings as $USER"           -X POST -H "Authorization: Token $NEWTOKEN" -H "$JSON" -d '{"pizza_id":1,"stars":5}' "$BASE/api/ratings"
expect 503 "GET  /api/status/503"                 "$BASE/api/status/503"

rm -f /tmp/qp_smoke_body
[ "$fail" = 0 ] && echo "ALL PASS" || { echo "SOMETHING FAILED"; exit 1; }
