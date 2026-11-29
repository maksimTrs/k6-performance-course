#!/usr/bin/env bash
# Reading the API contract (OpenAPI) and trying it in Postman
# Run:  bash 07_explore_api.sh
# The same calls are in 07_quickpizza.postman_collection.json for Postman.
# The contract is apps/quickpizza/quickpizza-openapi.yaml.

# --- keep
# Imports, settings and helpers. They are already in the start file.
BASE_URL="${BASE_URL:-http://localhost:3333}"
# show <label> <curl arguments...>  prints the status line and the start of the body
show() {
  local label="$1"; shift
  echo; echo "== $label"
  curl -s -w '\n-> HTTP %{http_code} in %{time_total}s\n' "$@" | cut -c1-300
}

# ---
# Before you script an API, call it by hand. You learn three things a
# load test will not tell you kindly: the exact URL, what the body looks
# like, and what "not logged in" looks like.
# Start with an endpoint that needs nothing. The contract lists it under
# the tag "pizza-text" with no "security" entry.
show "GET /api/quotes (public)" "$BASE_URL/api/quotes"

# ---
# Now an endpoint whose contract entry says  security: authToken.
# Call it with no token first and read the failure. 401 with a JSON error
# is what your checks will see if authentication breaks under load.
show "GET /api/doughs, no token" "$BASE_URL/api/doughs"

# ---
# The contract's securitySchemes section explains the header:
#   Authorization: Token <16 characters>
# QuickPizza has a built-in demo user whose token is abcdef0123456789.
# It is printed in QuickPizza's own examples, so it is not a secret.
TOKEN="abcdef0123456789"
show "GET /api/doughs, with token" -H "Authorization: Token $TOKEN" "$BASE_URL/api/doughs"

# ---
# The call this course tests most: POST /api/pizza.
# The contract gives the body schema, "Restrictions". All six fields are
# optional. A POST needs two more things than a GET: the Content-Type
# header and the body.
show "POST /api/pizza" -X POST "$BASE_URL/api/pizza" \
  -H "Authorization: Token $TOKEN" -H "Content-Type: application/json" \
  -d '{"maxCaloriesPerSlice":1000,"mustBeVegetarian":true,"maxNumberOfToppings":3,"minNumberOfToppings":2}'

# ---
# Where does a token come from for a real user? Two calls: register,
# then log in. The login reply holds the token. In a script you will
# take it from the reply and send it with every later request.
NAME="student$(date +%s)"
show "POST /api/users (register $NAME)" -X POST "$BASE_URL/api/users" \
  -H "Content-Type: application/json" -d "{\"username\":\"$NAME\",\"password\":\"secret123\"}"
show "POST /api/users/token/login" -X POST "$BASE_URL/api/users/token/login" \
  -H "Content-Type: application/json" -d "{\"username\":\"$NAME\",\"password\":\"secret123\"}"

# ---
# The contract and the running application do not always agree.
# The contract's example shows ingredient ids as "id". Look at the real
# reply above: the field is "ID". Scripts are written against the real
# reply, so always look at one before you write a check.
show "GET /api/ingredients/tomato" -H "Authorization: Token $TOKEN" "$BASE_URL/api/ingredients/tomato"

# ---
# Two helper endpoints worth knowing for later lessons: a reply with any
# status you ask for, and a reply after any delay you ask for.
show "GET /api/status/503" "$BASE_URL/api/status/503"
show "GET /api/delay/1" "$BASE_URL/api/delay/1"
