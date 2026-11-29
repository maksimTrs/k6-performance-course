#!/usr/bin/env bash
# One lab round for one lesson:
#   fault ON -> test (evidence is collected WHILE it runs) -> fault OFF ("the fix") -> same test -> compare.
#   bash run_lab.sh 01_n_plus_one.js n_plus_one
#   EVIDENCE_AT=150 bash run_lab.sh 05_memory_leak_soak.js memory_leak     (seconds into the run)
# Results: results/<fault>_before.json and results/<fault>_after.json (k6 --summary-export).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE" || exit 1
SCRIPT="${1:?lesson file in final/}"
FAULT="${2:?fault name}"
EVIDENCE_AT="${EVIDENCE_AT:-20}"
mkdir -p results
OUT=""
OTEL_ENV="${OTEL_ENV:-$HERE/../../stack/observability/k6-otel.env}"
if [ -f "$OTEL_ENV" ]; then
  set -a
  . "$OTEL_ENV"
  set +a
  OUT="--out opentelemetry"
fi
KEEP="✓|✗|http_req_duration\.|http_req_failed\.|http_reqs\.|http_req_waiting|dropped_iterations|thresholds on metrics|rate_limited|retries|client_timeouts|server_|name:"

run() { # $1 = before|after
  k6 run --quiet $OUT --tag testid="lab-$FAULT-$1" --summary-export "results/${FAULT}_$1.json" "final/$SCRIPT" > "results/${FAULT}_$1.log" 2>&1
  echo "$?" > "results/${FAULT}_$1.rc"
}
show() {
  grep -E "$KEEP" "results/${FAULT}_$1.log" | cut -c1-150 | sed 's/^/   /'
  echo "   k6 exit code: $(cat "results/${FAULT}_$1.rc")"
}

bash fault.sh alloff
bash evidence.sh reset
echo "=== BEFORE: fault $FAULT is ON ==="
bash fault.sh on "$FAULT"
sleep 2
run before &
sleep "$EVIDENCE_AT"
bash evidence.sh "$FAULT" > "results/${FAULT}_evidence.txt" 2>&1
wait
show before
echo "=== EVIDENCE (collected ${EVIDENCE_AT}s into the run) ==="
cat "results/${FAULT}_evidence.txt"
echo "=== FIX: switch $FAULT off ==="
bash fault.sh off "$FAULT"
sleep 3
echo "=== AFTER ==="
run after
show after
python3 final/10_before_after.py "$FAULT"
