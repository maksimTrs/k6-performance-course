#!/usr/bin/env bash
# Exit codes helper: produce every exit code for real and print a table.
#
#   ./01_exit_codes_run_all.sh
#
# Nothing here is typed on camera; the lesson runs it and reads the table.
# Exit code 97 (cloud test run failed) and 98 (cloud lost track of the test)
# need a Grafana Cloud run, so they are listed but not produced here.

# --- keep
# Shell safety and the working folder. Already there, not typed.
cd "$(dirname "$0")" || exit 1
SCRIPT=01_exit_codes.js
K6="k6 run --quiet --summary-mode disabled"
printf '%-34s %s\n' "what happened" "exit code"
printf '%-34s %s\n' "----------------------------------" "---------"

row() { printf '%-34s %s\n' "$1" "$2"; }

# --- keep
# One run per mode of the lesson script.
for mode in pass check_fail iteration_throw threshold bad_threshold init_exception \
            setup_timeout setup_throw teardown_timeout abort fail; do
  MODE=$mode $K6 $SCRIPT >/dev/null 2>&1
  row "MODE=$mode" "$?"
done

# --- keep
# Things that go wrong before or around the script.
$K6 does_not_exist.js >/dev/null 2>&1
row "script file not found" "$?"

$K6 --duration abc $SCRIPT >/dev/null 2>&1
row "flag k6 cannot parse" "$?"

$K6 --stage 1s:2 --iterations 3 $SCRIPT >/dev/null 2>&1
row "options that contradict" "$?"

MODE=threshold $K6 --no-thresholds $SCRIPT >/dev/null 2>&1
row "threshold + --no-thresholds" "$?"

# Ctrl+C. A CI job that is cancelled sends the same signal.
MODE=pass $K6 --iterations 100000 --duration 30s $SCRIPT >/dev/null 2>&1 &
pid=$!
sleep 3
kill -INT $pid
wait $pid
row "interrupted (Ctrl+C / SIGINT)" "$?"

# The REST API cannot start because the port is taken (QuickPizza owns 3333).
MODE=pass $K6 --address localhost:3333 $SCRIPT >/dev/null 2>&1
row "REST API port already in use" "$?"

# The classic pipeline bug: a pipe hides the exit code of k6.
MODE=threshold $K6 $SCRIPT 2>&1 | tail -n 1 >/dev/null
row "threshold, but piped to tail" "$?"

set -o pipefail
MODE=threshold $K6 $SCRIPT 2>&1 | tail -n 1 >/dev/null
row "same, with set -o pipefail" "$?"
