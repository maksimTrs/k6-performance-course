#!/usr/bin/env bash
# Common mistakes when reading results, each one reproduced with a real run
# Run:  bash 10_common_mistakes.sh
# Every block is a short run (six to eight seconds) and prints the numbers that show one mistake.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
mkdir -p ../samples
rm -f ../samples/mistake-*.json
# Print one entry of a classic summary export file: a metric's numbers, or the thresholds.
show() { python3 - "$@" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))['metrics']
m = d[sys.argv[2]]
print({k: round(v, 1) if isinstance(v, float) else v for k, v in m.items()})
PY
}

# ---
# Mistake 1 and 2: the average, and fast errors.
# Every twentieth shopper gets a 503 at checkout. A failed request comes back almost at once,
# so it pulls the average DOWN. Compare avg, med and p(95) of the checkout requests.
echo "===== average, median and p95 of checkout, with fast errors ====="
k6 run --quiet -e DURATION=8s -e ERROR_EVERY=20 --summary-trend-stats="count,avg,med,p(95)" \
  --summary-export=../samples/mistake-errors.json 01_reading_results.js >/dev/null
show ../samples/mistake-errors.json 'http_req_duration{name:checkout}'

# ---
# Mistake 6: reading the summary export file the wrong way round.
# Under thresholds in this file, true means the threshold FAILED.
echo "===== the same run: thresholds in the export file ====="
python3 -c "import json; print(json.load(open('../samples/mistake-errors.json'))['metrics']['http_req_failed']['thresholds'])"

# ---
# Mistake 4: a threshold that judges nothing. We wrote two rules; read both rules in the THRESHOLDS block.
echo "===== a threshold with a spelling mistake in its tag ====="
k6 run -e DURATION=6s 10_silent_alarm.js | grep -A6 "THRESHOLDS"

# ---
# Mistake 5: one run against one run. The same script, run twice, with nothing changed.
echo "===== the same build, run twice ====="
for i in 1 2; do
  k6 run --quiet -e DURATION=6s --summary-trend-stats="p(95)" --summary-export=../samples/mistake-run$i.json 01_reading_results.js >/dev/null
  echo -n "run $i: "; show ../samples/mistake-run$i.json 'http_req_duration{name:pizza}'
done

# ---
# Mistake 8: summary mode disabled, to keep the terminal quiet. It also switches off the export file.
echo "===== disabled summary and the export file ====="
k6 run --quiet -e DURATION=4s --summary-mode=disabled --summary-export=../samples/mistake-disabled.json 01_reading_results.js
ls ../samples/mistake-disabled.json
