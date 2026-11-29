#!/usr/bin/env bash
# Practice 13 - solution: from a run to a decision
# Run:  bash solution.sh        (needs QuickPizza on :3333 and the Python packages from ../final/requirements.txt)
# Output: ./out/

# --- keep
set -uo pipefail
cd "$(dirname "$0")"
FINAL=../final
OUT="$PWD/out"
PY="${PYTHON:-python3}"
mkdir -p "$OUT"

# ---
# Step 1: one baseline run through handleSummary. OUT_DIR tells 04_handle_summary.js's
# script where to write summary.json, summary.txt and junit.xml.
(cd "$FINAL" && k6 run --quiet -e OUT_DIR="$OUT" 04_handle_summary.js >/dev/null)
echo "baseline: $(head -1 "$OUT/summary.txt")"

# ---
# Step 2: one candidate run, then the single-run comparison.
# The exit code of the compare tool is the gate: 1 means "regression".
(cd "$FINAL" && k6 run --quiet --summary-export="$OUT/candidate.json" -e CHECKOUT_DELAY=0.105 01_reading_results.js >/dev/null)
"$PY" "$FINAL/07_compare_runs.py" "$OUT/summary.json" "$OUT/candidate.json" --md "$OUT/compare.md"
echo "single-run compare exit code: $?"

# ---
# Step 3: the repeat-run study. Five runs each, one after the other.
# This is the slow step (about 4 minutes) and the one that answers the question.
"$PY" "$FINAL/08_noise_study.py" run --label practice-base --runs 5
"$PY" "$FINAL/08_noise_study.py" run --label practice-cand --runs 5 --env CHECKOUT_DELAY=0.105
"$PY" "$FINAL/08_noise_study.py" compare practice-base practice-cand \
  --metric "http_req_duration{name:checkout}" --stat "p(95)" | tee "$OUT/noise.txt"

# ---
# Step 4: the one-page report for the baseline run.
"$PY" "$FINAL/09_manager_report.py" "$OUT/summary.json" --title "QuickPizza checkout (baseline)" \
  --out "$OUT/manager-report.html" --pdf

# --- keep
# Step 5, the answer (ours, from the build box run in RUNLOG.md):
# a single pair of runs cannot see a 5 % change: checkout p95 went 101.2 -> 106.9 ms (+5.6 %),
# inside the 10 % tolerance, verdict "same".
# Five runs each can: 101.56 -> 106.81 ms (+5.2 %), run-to-run noise 0.6 %, p-value 0.008: real.
# Whether to block the merge is a product decision: the budget is 250 ms and the candidate
# is still at about 107 ms.
ls -la "$OUT"
