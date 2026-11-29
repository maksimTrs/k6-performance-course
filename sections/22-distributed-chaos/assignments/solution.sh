#!/usr/bin/env bash
# Assignment 22 solution: distributed run + a 150 ms delay from second 30 to second 60.
#   bash sections/22-distributed-chaos/assignments/solution.sh        (from the repository root)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ROOT"
kubectl create configmap slowshop-browse --from-file=k8s/scripts/slowshop-browse.js --dry-run=client -o yaml | kubectl apply -f -
bash k8s/host-otlp.sh >/dev/null
# a TestRun runs once: remove an old one and WAIT until its pods are gone before applying again
kubectl delete testrun shop-chaos --ignore-not-found >/dev/null
kubectl wait --for=delete pod -l k6_cr=shop-chaos --timeout=120s >/dev/null 2>&1 || true
kubectl apply -f sections/22-distributed-chaos/assignments/solution.yaml
# wait until the runners have started the test (the starter pod has completed)
kubectl wait --for=jsonpath='{.status.stage}'=started testrun/shop-chaos --timeout=120s
sleep 30
bash k8s/chaos/netem.sh add slowshop "delay 150ms"
sleep 30
bash k8s/chaos/netem.sh del slowshop
kubectl wait --for=jsonpath='{.status.stage}'=finished testrun/shop-chaos --timeout=180s
bash k8s/chaos/netem.sh show slowshop
sleep 10
bash k8s/collect-results.sh shop-chaos 4m
# Answers (numbers from the build box run are in ../RUNLOG.md):
#  - each runner sends a third of the load. The operator gave each runner an execution segment
#    (0:1/3, 1/3:2/3, 2/3:1), so the 90 iterations/second of the script are split 30/30/30.
#  - the merged p95 comes from Prometheus (native histograms); each runner's own summary and its
#    thresholds only saw that runner's third.
#  - the surprise: 150 ms of delay did NOT add 150 ms. On the build box the p95 went to about 4 SECONDS
#    and 3 percent of requests failed. netem delays every packet that LEAVES the SlowShop pod, and that
#    includes its queries to Postgres and Redis. One request = several database round trips, each
#    150 ms slower, the connection pool fills up, requests queue. QuickPizza in lesson 22.7 has no
#    database behind it, so the same fault only added the delay itself. Same fault, different system,
#    different answer to "does it degrade or fall over".
