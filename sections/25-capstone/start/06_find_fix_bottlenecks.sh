#!/usr/bin/env bash
# Capstone: find and fix two bottlenecks
# Run:  bash 06_find_fix_bottlenecks.sh          (about 4 minutes: two 60 s runs plus evidence)
# The loop from the bottleneck lab, applied to an unknown release:
# test -> read the failed thresholds -> follow the evidence -> fix ONE thing -> same test again.

# --- keep
# Setup that is not typed on camera.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
LAB="$ROOT/sections/16-bottleneck-lab"
RES="$ROOT/capstone/results"
mkdir -p "$RES"
# one test run; prints only the lines that failed, saves the summary as JSON
run() {
  TESTID="capstone-$1-$(date +%H%M%S)" bash "$HERE/05_dashboards_run.sh" short > "$RES/$1.log" 2>&1
  cp "$RES/$(cat "$RES/last_testid").json" "$RES/$1.json"
  grep -E "✗" "$RES/$1.log" | grep -v "↳" | sed 's/^ */   FAILED: /' || true
  grep -B1 "✗ 'p" "$RES/$1.log" | grep "name:" | sed 's/^ */   on: /' || true
}

# ---
# Round 0: the release as delivered. We do not guess: the failed thresholds
# tell us WHICH requests break the SLO. That list is the to-do list.


# ---
# Suspect 1: recommendations are slow. Our own code and database are idle,
# so we look at what the service CALLS. The evidence script from the
# slow downstream lab prints the outgoing-call metrics and the slowest traces.


# ---
# Suspect 2: "my orders" is slow, and only that request. One slow endpoint
# with a busy database points at a query. The evidence script from the
# missing index lab shows the plan: a sequential scan on orders.


# ---
# The fixes. In a real project these are two pull requests: a client
# timeout with a fallback, and CREATE INDEX on orders(user_id). In the lab
# a fix is "switch the fault off". Fix, then run the SAME test again.


# ---
# The write-up: every request from the SLO list, before and after, from the
# two summary files. Nothing typed by hand.
