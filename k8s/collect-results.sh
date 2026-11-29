#!/usr/bin/env bash
# One result for a distributed run: asks Prometheus, where every runner sent its metrics.
# Usage: bash k8s/collect-results.sh <testid> [window, default 15m]
set -euo pipefail
TESTID="${1:?testid}"; WIN="${2:-15m}"; PROM="${PROM_URL:-http://localhost:9090}"
q() { curl -s "$PROM/api/v1/query" --data-urlencode "query=$1" | python3 -c '
import sys, json
for r in json.load(sys.stdin)["data"]["result"]:
    lab = ",".join(f"{k}={v}" for k, v in r["metric"].items()) or "all runners"
    print(f"  {lab:28s} {float(r["value"][1]):.2f}")'; }
S="{testid=\"$TESTID\"}"
echo "requests per runner:";      q "sum by (instance_id)(max_over_time(k6_http_reqs_total$S[$WIN]))"
echo "requests in total:";        q "sum(max_over_time(k6_http_reqs_total$S[$WIN]))"
echo "failed requests in total:"; q "sum(max_over_time(k6_http_req_failed_total{testid=\"$TESTID\",condition=\"nonzero\"}[$WIN])) or vector(0)"
# Native histograms (the TestRun sets the exponential-histogram variable) merge exactly.
# The "or" part is the fallback for runs that sent classic fixed buckets.
echo "p95 over ALL runners (ms):"; q "histogram_quantile(0.95, sum(increase(k6_http_req_duration_milliseconds$S[$WIN]))) or histogram_quantile(0.95, sum by (le)(max_over_time(k6_http_req_duration_milliseconds_bucket$S[$WIN])))"
echo "p95 per runner (ms):";      q "histogram_quantile(0.95, sum by (instance_id)(increase(k6_http_req_duration_milliseconds$S[$WIN]))) or histogram_quantile(0.95, sum by (le, instance_id)(max_over_time(k6_http_req_duration_milliseconds_bucket$S[$WIN])))"
echo "threshold lines from each runner's own log (each saw only its share):"
kubectl logs -l "k6_cr=$TESTID,runner=true" --tail=200 --prefix 2>/dev/null | grep -E "✓|✗|thresholds on metrics" || true
