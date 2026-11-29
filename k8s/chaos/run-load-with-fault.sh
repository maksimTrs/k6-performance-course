#!/usr/bin/env bash
# Runs sections/22-distributed-chaos/final/07_load_plus_faults.js and injects
# a fault during the middle act only.
# Usage: bash k8s/chaos/run-load-with-fault.sh ["delay 200ms"] [app label]
#   FAULT=kill bash k8s/chaos/run-load-with-fault.sh     -> delete one pod instead
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SPEC="${1:-delay 200ms}"; APP="${2:-quickpizza}"; ACT="${ACT_SECONDS:-20}"
SCRIPT="${SCRIPT:-$ROOT/sections/22-distributed-chaos/final/07_load_plus_faults.js}"
ACT_SECONDS="$ACT" k6 run --quiet --tag testid="${TESTID:-load-plus-fault}" "$SCRIPT" &
K6=$!
# act one is the healthy baseline: wait until it is over
sleep "$ACT"
if [ "${FAULT:-netem}" = "kill" ]; then
  echo ">>> fault on: delete one $APP pod"
  kubectl delete "$(kubectl get pods -l "app=$APP" -o name | head -1)" --wait=false
  sleep "$ACT"
else
  echo ">>> fault on: netem $SPEC"
  bash "$ROOT/k8s/chaos/netem.sh" add "$APP" "$SPEC"
  # remove it a little early so act three starts clean
  sleep $((ACT - 4))
  echo ">>> fault off"
  bash "$ROOT/k8s/chaos/netem.sh" del "$APP"
fi
wait "$K6" && echo "k6 exit 0: degraded but did not fall over" || { rc=$?; echo "k6 exit $rc: a threshold failed, read which act"; exit "$rc"; }
