#!/usr/bin/env bash
# What did Prometheus actually receive?
# Run:  ./03_what_arrived.sh otel-first-run
# Run it right after 03_otel_output.js. It asks Prometheus four questions
# with curl, so you see the raw answers before any dashboard hides them.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -euo pipefail
TESTID="${1:-otel-first-run}"
PROM="${PROM_URL:-http://localhost:9090}"
q() { curl -s -G "$PROM/api/v1/query" --data-urlencode "query=$1"; }

# ---
# Question 1: which metric names arrived for this run?
# Every k6 tag became a label, so we can ask for "all series that carry
# testid=<our run>" and print only their names.
echo "== metric names for testid=$TESTID"
curl -s -G "$PROM/api/v1/series" --data-urlencode "match[]={testid=\"$TESTID\"}" |
  python3 -c "import json,sys; print('\n'.join(sorted({s['__name__'] for s in json.load(sys.stdin)['data']})))"

# ---
# Question 2: what labels does one request counter have?
# Look for: name, method, status, scenario, testid (your tags) and
# job="k6", service_name="k6" (added because k6 calls itself the service "k6").
echo; echo "== labels on k6_http_reqs_total"
q "k6_http_reqs_total{testid=\"$TESTID\"}" |
  python3 -c "import json,sys; [print(r['metric'], '=>', r['value'][1]) for r in json.load(sys.stdin)['data']['result']]"

# ---
# Question 3: how does a Rate metric look?
# http_req_failed is a Rate in k6. Over OpenTelemetry it is ONE counter
# with a label "condition": nonzero = the failed ones, zero = the good ones.
# The failure rate is nonzero divided by both. If nothing failed, the
# nonzero series does not exist at all; "or vector(0)" covers that.
echo; echo "== http_req_failed by condition"
q "sum by (condition) (k6_http_req_failed_total{testid=\"$TESTID\"})" |
  python3 -c "import json,sys; [print(r['metric'], '=>', r['value'][1]) for r in json.load(sys.stdin)['data']['result']]"

# ---
# Question 4: a Trend. By default it is a histogram with 15 fixed buckets
# (0, 5, 10, 25, 50, 75, 100, 250, 500 ... 10000 ms). Count how many
# requests fell under each edge. Remember this list: the native histograms lesson is about
# why it is too coarse.
echo; echo "== http_req_duration buckets (le = less than or equal, in ms)"
q "sum by (le) (k6_http_req_duration_milliseconds_bucket{testid=\"$TESTID\"})" |
  python3 -c "import json,sys; rows = sorted((float(r['metric']['le']), r['value'][1]) for r in json.load(sys.stdin)['data']['result']); [print(f'  le={le:<8g} {n}') for le, n in rows]; print('  (no classic buckets: this run sent native histograms, see 05_native_histograms.js)') if not rows else None"
