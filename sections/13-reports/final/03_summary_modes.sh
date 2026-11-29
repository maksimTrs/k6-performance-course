#!/usr/bin/env bash
# Summary modes and the JSON summary
# Run:  bash 03_summary_modes.sh
# The end-of-test summary has three modes, and two machine-readable formats.
# (--no-summary was removed in k6 v2. Its replacement is --summary-mode=disabled.)

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
mkdir -p ../samples
SCRIPT=01_reading_results.js
RUN="k6 run --quiet -e DURATION=8s $SCRIPT"

# ---
# Mode 1: compact. This is the default: thresholds, checks, then the metrics by family.
echo "===== --summary-mode=compact (default) ====="
$RUN --summary-mode=compact | head -40

# ---
# Mode 2: full. Everything in compact, plus one block per GROUP and per SCENARIO.
# Use it when a test has several scenarios and you need each one's numbers.
# It is long, so in CI send it to a file.
echo "===== --summary-mode=full ====="
$RUN --summary-mode=full > ../samples/summary-full.txt
grep -n "█" ../samples/summary-full.txt

# ---
# Mode 3: disabled. No summary at all: handleSummary is not called
# and --summary-export writes no file either.
# Use it when another tool owns the results (an output to Prometheus, for example).
# The exit code still reflects the thresholds.
echo "===== --summary-mode=disabled ====="
$RUN --summary-mode=disabled; echo "exit code: $?"

# ---
# Shaping the numbers: which statistics, and which unit.
# The default columns stop at p(95). Ask for p(99) and count when you need them.
echo "===== --summary-trend-stats / --summary-time-unit ====="
$RUN --summary-trend-stats="count,med,p(95),p(99),p(99.9),max" --summary-time-unit=ms | grep -A2 "http_req_duration"

# ---
# The JSON summary, format 1: --summary-export. One JSON file with every metric,
# keyed by metric name. This is what our compare tool reads later in this section.
# Trap in this format: under "thresholds", true means the threshold FAILED.
# (In handleSummary the same information is { ok: true } = passed. Do not mix them up.)
echo "===== --summary-export (classic format) ====="
$RUN --summary-export=../samples/summary-export.json >/dev/null
python3 -c "import json; d=json.load(open('../samples/summary-export.json')); print(list(d)); print(d['metrics']['http_req_duration'])"

# ---
# The JSON summary, format 2: add --new-machine-readable-summary.
# Same flag, new layout: metadata (k6 version, time), config, and results as lists.
# The same switch changes what handleSummary receives, so pick one format per project.
# In k6 v2.4 the new layout has a fixed set of trend values (avg, min, med, max, p90, p95):
# our extra p(99) is not in it. Need p(99) in a file? Use the classic format.
echo "===== --summary-export + --new-machine-readable-summary ====="
$RUN --new-machine-readable-summary --summary-export=../samples/summary-export-new.json >/dev/null
python3 -c "import json; d=json.load(open('../samples/summary-export-new.json')); print(list(d), d['metadata']); print([m for m in d['results']['metrics'] if m['name']=='http_req_duration'][0])"
