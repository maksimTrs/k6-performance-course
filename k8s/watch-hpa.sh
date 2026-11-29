#!/usr/bin/env bash
# Prints one line every 5 s: seconds since start, the HPA line, pods Ready. Ctrl-C to stop.
#   bash k8s/watch-hpa.sh [seconds, default 240]
END=$(( $(date +%s) + ${1:-240} ))
T0=$(date +%s)
while [ "$(date +%s)" -lt "$END" ]; do
  HPA=$(kubectl get hpa slowshop --no-headers 2>/dev/null | awk '{print $3$4" min="$(NF-3)" max="$(NF-2)" replicas="$(NF-1)}')
  READY=$(kubectl get deploy slowshop -o jsonpath='{.status.readyReplicas}')
  printf 't=%3ss  %s  ready=%s\n' "$(( $(date +%s) - T0 ))" "$HPA" "${READY:-0}"
  sleep 5
done
