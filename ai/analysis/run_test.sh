#!/usr/bin/env bash
# Run the Section 24 test once and save everything the results pack needs.
#   bash ai/analysis/run_test.sh <run-name> [fault-to-switch-on]
# Writes ai/analysis/runs/<run-name>/{summary.json,metadata.json,k6.log}
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NAME="${1:?run name}"; FAULT="${2:-}"
SHOP_URL="${SHOP_URL:-http://localhost:8081}"
OUT="$HERE/runs/$NAME"; mkdir -p "$OUT"
TESTID="${TESTID:-s24-$NAME-$(date +%H%M%S)}"

# A fault is switched on only for this run and always switched off again.
if [ -n "$FAULT" ]; then
  curl -s -X PUT "$SHOP_URL/admin/faults/$FAULT" -H 'Content-Type: application/json' -d '{"enabled":true}' >/dev/null
  trap 'curl -s -X PUT "$SHOP_URL/admin/faults/$FAULT" -H "Content-Type: application/json" -d "{\"enabled\":false}" >/dev/null' EXIT
fi
FAULTS="$(curl -s "$SHOP_URL/admin/faults")"
START="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

# Metrics also go to the shared stack (OTLP), tagged with the test id, so Grafana can show this run.
K6_OTEL_GRPC_EXPORTER_ENDPOINT="${OTLP_ENDPOINT:-localhost:4317}" K6_OTEL_GRPC_EXPORTER_INSECURE=true \
K6_OTEL_METRIC_PREFIX=k6_ K6_OTEL_EXPORT_INTERVAL=5s \
k6 run -q --out opentelemetry --tag testid="$TESTID" -e OUT_DIR="$OUT" -e SHOP_URL="$SHOP_URL" \
  "$HERE/k6/shop_browse_buy.js" > "$OUT/k6.log" 2>&1
EXIT_CODE=$?
END="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

# Run metadata: the facts about the run that are not in the k6 summary.
cat > "$OUT/metadata.json" <<JSON
{
  "testid": "$TESTID",
  "run_name": "$NAME",
  "started_at": "$START",
  "ended_at": "$END",
  "k6_exit_code": $EXIT_CODE,
  "k6_version": "$(k6 version | head -1 | awk '{print $2}')",
  "script": "ai/analysis/k6/shop_browse_buy.js",
  "git_sha": "$(git -C "$HERE" rev-parse --short HEAD 2>/dev/null || echo unversioned)",
  "target": "$SHOP_URL",
  "faults": $FAULTS,
  "load_generator": {"host": "$(hostname)", "cpus": $(nproc), "memory_gb": $(free -g | awk '/Mem:/{print $2}')}
}
JSON
echo "run $NAME: testid=$TESTID exit=$EXIT_CODE -> $OUT"
grep -E "✓|✗" "$OUT/k6.log" | head -12
