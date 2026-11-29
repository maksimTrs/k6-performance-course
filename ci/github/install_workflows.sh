#!/usr/bin/env bash
# Copy the Section 19 lesson workflows to where GitHub looks for them.
#
#   ci/github/install_workflows.sh                 # -> ci/github/workflows/ (the checked-in copies)
#   ci/github/install_workflows.sh .github/workflows   # -> a real repo
#   ci/github/install_workflows.sh --check         # exit 1 if the checked-in copies are stale
#
# The lesson files in sections/19-github-actions/final/ are the source of truth.
# GitHub only reads .github/workflows/ at the repository root.
set -euo pipefail
cd "$(dirname "$0")/../.."

SRC=sections/19-github-actions/final
declare -a MAP=(
  "01_first_workflow.yml:k6-01-first-workflow.yml"
  "02_start_app_smoke_teardown.yml:k6-02-smoke.yml"
  "03_fail_pr_on_threshold.yml:k6-03-pr-gate.yml"
  "04_report_artifact_pr_comment.yml:k6-04-report.yml"
  "05_secrets_environments.yml:k6-05-secrets.yml"
  "06_nightly_schedule.yml:k6-06-nightly.yml"
  "07_baseline_comparison.yml:k6-07-baseline.yml"
  "08_browser_in_ci.yml:k6-08-browser.yml"
)

if [ "${1:-}" = "--check" ]; then
  for pair in "${MAP[@]}"; do
    cmp -s "$SRC/${pair%%:*}" "ci/github/workflows/${pair##*:}" || { echo "stale: ${pair##*:}"; exit 1; }
  done
  echo "ci/github/workflows is up to date"
  exit 0
fi

DEST="${1:-ci/github/workflows}"
mkdir -p "$DEST"
for pair in "${MAP[@]}"; do
  cp "$SRC/${pair%%:*}" "$DEST/${pair##*:}"
  echo "$DEST/${pair##*:}"
done
