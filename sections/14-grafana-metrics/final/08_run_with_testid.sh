#!/usr/bin/env bash
# Build a test id, run with it, print the link to the run
# Run:  ./08_run_with_testid.sh [script.js]
# The id is made here, outside the script, because it must be different
# for every run and the same for everything that belongs to one run.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
SCRIPT="${1:-08_testid.js}"
GRAFANA="${GRAFANA_URL:-http://localhost:3000}"
PROM="${PROM_URL:-http://localhost:9090}"
source ../../../stack/observability/k6-otel.env

# ---
# A test id a human can read: what, when, which code.
#   what       the script name without the number and .js
#   when       date and time, sortable, so the newest is last in a list
#   which code the short git commit, or "nogit" outside a repository
# Keep it short and stable in shape. Never put a random UUID alone: in
# three weeks nobody knows what 7f3a9c... was.
WHAT="$(basename "$SCRIPT" .js | sed 's/^[0-9]*_//')"
WHEN="${WHEN_OVERRIDE:-$(date +%Y%m%d-%H%M%S)}"
CODE="$(git rev-parse --short HEAD 2>/dev/null || echo nogit)"
TESTID="${WHAT}-${WHEN}-${CODE}"
echo "TESTID=$TESTID"

# ---
# Run. --tag puts a label on every metric sample. All three run tags go
# on the command line together, because one --tag replaces every tag set
# in the script's options. Remember the start and end time in
# milliseconds for the link.
FROM_MS=$(($(date +%s) * 1000 - 10000))
k6 run --quiet -o opentelemetry --tag "testid=$TESTID" --tag "env=local" --tag "build=$CODE" "$SCRIPT"
EXIT=$?
TO_MS=$(($(date +%s) * 1000 + 15000))

# ---
# Proof that the id arrived: ask Prometheus which runs it knows.
# label_values in the dashboard variable does the same thing.
sleep 6
echo; echo "runs Prometheus knows that start with '$WHAT':"
curl -s -G "$PROM/api/v1/label/testid/values" --data-urlencode "match[]=k6_vus" |
  python3 -c "import json,sys; [print('  ', v) for v in json.load(sys.stdin)['data'] if v.startswith('$WHAT')]"

# ---
# A link that opens the dashboard on exactly this run and exactly this
# time window. Print it at the end of every CI job: one click from a
# failed build to its graphs.
echo; echo "Open this run:"
echo "$GRAFANA/d/k6-test-run/k6-test-run?var-testid=$TESTID&from=$FROM_MS&to=$TO_MS"
exit "$EXIT"
