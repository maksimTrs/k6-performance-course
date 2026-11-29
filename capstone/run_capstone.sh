#!/usr/bin/env bash
# Runs the whole reference solution end to end (about 6 minutes).
#   bash capstone/run_capstone.sh
# Needs: SlowShop on 8081, the observability stack (Grafana 3000, OTLP 4317), k6, python3.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
F="$ROOT/sections/25-capstone/final"
R="$ROOT/capstone/results"
mkdir -p "$R"
step() { echo; echo "######## $1"; }

step "workload model (prints the arithmetic, sends no load)"
k6 run --quiet -e PROFILE=load "$F/02_workload_model.js" 2>&1 | grep -E "msg=" | sed 's/.*msg="\(.*\)" source.*/\1/'

step "smoke: does the script work"
bash "$ROOT/capstone/plant_release.sh" fixed >/dev/null
k6 run --quiet -e PROFILE=smoke "$F/04_thresholds_gate.js" 2>&1 | grep -E "✓|✗|http_reqs\." | cut -c1-120
echo "smoke exit code: ${PIPESTATUS[0]}"

step "the faulty release, evidence, fixes, re-test"
bash "$F/06_find_fix_bottlenecks.sh"

step "the gate on both runs (k6 exit codes are in the logs)"
grep -h "k6 exit code" "$R/before.log" "$R/after.log"

step "pipeline steps, locally, smoke profile"
bash "$ROOT/capstone/run_pipeline_local.sh" smoke | tail -6

step "report (offline, recorded text + real numbers)"
python3 "$F/08_ai_report.py" "$R/after.json" | tee "$R/REPORT.md"
echo "report exit code: ${PIPESTATUS[0]}"
