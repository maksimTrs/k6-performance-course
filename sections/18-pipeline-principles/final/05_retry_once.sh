#!/usr/bin/env bash
# Keeping gates from flaking (the retry rule)
#
#   ./05_retry_once.sh                       # passes first time
#   INJECT_DELAY=0.8 ./05_retry_once.sh      # fails twice -> a real regression
#
# "Just retry until it is green" hides real problems. This script allows exactly
# one retry, only for one exit code, and it never hides that a retry happened.

# --- keep
# Shell safety and the working folder. Already there, not typed.
set -uo pipefail
cd "$(dirname "$0")" || exit 1
SCRIPT="${1:-05_stable_gates.js}"
run_k6() { k6 run --quiet --summary-mode disabled -e "INJECT_DELAY=${INJECT_DELAY:-}" "$SCRIPT"; }

# ---
# First attempt. Save the exit code at once, before any other command replaces $?.
run_k6
first=$?

# ---
# Only exit code 99 may be retried: the test ran fine and a threshold was crossed.
# Every other code means the test itself is broken (script error, bad config,
# setup timeout). Running a broken test again cannot fix it, it only wastes time.
if [ "$first" -eq 0 ]; then
  echo "gate: passed on the first attempt"
  exit 0
fi
if [ "$first" -ne 99 ]; then
  echo "gate: k6 exit code $first is not a threshold failure, no retry"
  exit "$first"
fi

# ---
# Second and last attempt, after a short pause so a busy neighbour can calm down.
echo "gate: threshold crossed, one retry in 5 seconds"
sleep 5
run_k6
second=$?

# ---
# Two failures in a row is a regression: fail the build.
# Fail then pass is "flaky": the build goes on, but the word FLAKY is printed so
# it can be counted. A gate that is flaky every week has a wrong threshold or a
# noisy environment, and that needs a fix, not a third retry.
if [ "$second" -eq 0 ]; then
  echo "gate: FLAKY - failed once, passed on retry. Record this."
  exit 0
fi
echo "gate: failed twice (exit codes $first, $second). This is a real regression."
exit "$second"
