#!/usr/bin/env bash
# The steps of sections/25-capstone/final/07_pipeline.yml, run locally, so the pipeline logic
# can be checked without pushing to GitHub. SlowShop must already be running on 8081.
#   bash capstone/run_pipeline_local.sh [profile, default smoke]
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROFILE="${1:-smoke}"
mkdir -p "$ROOT/capstone/results"
cd "$ROOT/sections/25-capstone/final" || exit 1
echo "::group::Run the capstone test ($PROFILE)"
k6 run --quiet -e PROFILE="$PROFILE" --tag testid="ci-local-$(date +%s)" \
  --summary-export "$ROOT/capstone/results/ci-summary.json" 04_thresholds_gate.js
RC=$?
echo "::endgroup::"
echo "::group::Build the report"
AI_PROVIDER=fake python3 08_ai_report.py "$ROOT/capstone/results/ci-summary.json" > "$ROOT/capstone/results/ci-report.md"
head -12 "$ROOT/capstone/results/ci-report.md"
echo "::endgroup::"
ls -1 "$ROOT"/capstone/results/ci-*
echo "gate exit code: $RC  (0 = pass, 99 = a threshold failed)"
exit "$RC"
