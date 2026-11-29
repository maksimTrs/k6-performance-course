#!/usr/bin/env bash
# Section 18 assignment - solution.
#   ./gate.sh
#   INJECT_DELAY=0.8 ./gate.sh
set -uo pipefail

# Run from the repository root, wherever the script was called from.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel 2>/dev/null || echo "$(dirname "$0")/../../../..")" || exit 1

SCRIPT="${K6_SCRIPT:-ci/tests/smoke.js}"
export TESTID="${TESTID:-local-$(date +%s)}"
export DURATION="${DURATION:-10s}"
mkdir -p results/history

p95() {
  python3 -c 'import json,sys; print(round(json.load(open("results/summary.json"))["metrics"]["http_req_duration"]["values"]["p(95)"], 2))' 2>/dev/null || echo "n/a"
}

run_once() {
  rm -f results/summary.json
  k6 run --quiet "$SCRIPT" > results/k6.log 2>&1
  local code=$?
  echo "$(date -u +%FT%TZ),$TESTID,$code,$(p95)" >> results/history/runs.csv
  return $code
}

run_once
first=$?

if [ "$first" -eq 0 ]; then
  echo "gate: passed (p95 $(p95) ms)"
  exit 0
fi
if [ "$first" -ne 99 ]; then
  echo "gate: k6 exit code $first, the test itself is broken. No retry. See results/k6.log"
  exit "$first"
fi

echo "gate: threshold crossed (p95 $(p95) ms), one retry in 5 seconds"
sleep 5
run_once
second=$?

if [ "$second" -eq 0 ]; then
  echo "gate: FLAKY - failed once, passed on retry"
  exit 0
fi
echo "gate: failed twice (exit codes $first, $second), this is a real regression"
exit "$second"
