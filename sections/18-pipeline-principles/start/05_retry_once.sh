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


# ---
# Only exit code 99 may be retried: the test ran fine and a threshold was crossed.
# Every other code means the test itself is broken (script error, bad config,
# setup timeout). Running a broken test again cannot fix it, it only wastes time.


# ---
# Second and last attempt, after a short pause so a busy neighbour can calm down.


# ---
# Two failures in a row is a regression: fail the build.
# Fail then pass is "flaky": the build goes on, but the word FLAKY is printed so
# it can be counted. A gate that is flaky every week has a wrong threshold or a
# noisy environment, and that needs a fix, not a third retry.
