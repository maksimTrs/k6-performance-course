#!/usr/bin/env bash
# Fault injection on a service: latency, loss and a dead pod
# Run:  bash 06_fault_injection.sh          (needs the kind cluster with QuickPizza)
#
# STATUS OF xk6-disruptor (checked November 2026, k6 v2.4.0):
#   - the repository grafana/xk6-disruptor is ARCHIVED (read-only, no fixes)
#   - it imports go.k6.io/k6 (v1); k6 v2 moved to go.k6.io/k6/v2, so
#     "xk6 build v2.4.0 --with github.com/grafana/xk6-disruptor" does not compile
#   - it still runs with an old k6 v1.3 binary: see k8s/chaos/disruptor-legacy.js
# So in this course we inject faults with plain Kubernetes tools. The idea is
# the same: break ONE thing on purpose, for a short time, and watch.

# --- keep
# Setup that is not typed on camera.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
URL="${URL:-http://localhost:30333/api/quotes}"
# three fresh requests, print the total time of each
probe() { for _ in 1 2 3; do curl -s -o /dev/null -w '%{time_total}s ' "$URL"; done; echo; }

# ---
# Step 1: always measure BEFORE the fault. Without a baseline you cannot say
# what the fault changed. On a local cluster this is about one millisecond.
echo "baseline:"; probe

# ---
# Step 2: latency. tc netem is the Linux kernel's network emulator.
# We add 200 ms to every packet that LEAVES the app pods. An ephemeral debug
# container with the NET_ADMIN capability runs the tc command inside the
# pod's network namespace. The app container is not restarted or changed.
kubectl debug "$(kubectl get pods -l app=quickpizza -o name | head -1)" \
  --image=nicolaka/netshoot:v0.14 --profile=netadmin --quiet \
  -- tc qdisc replace dev eth0 root netem delay 200ms
# the helper does the same for EVERY pod of the app and waits until it is applied
bash "$ROOT/k8s/chaos/netem.sh" add quickpizza "delay 200ms"

# ---
# Step 3: measure again. Expect about 400 ms, not 200. A new connection pays
# twice: once for the TCP handshake answer and once for the HTTP response.
# A k6 VU that keeps its connection open pays 200 ms per request.
echo "with 200 ms delay:"; probe

# ---
# Step 4: errors. "loss 30%" drops 3 of 10 packets. TCP retransmits, so the
# client does not see a neat HTTP 500: it sees slow requests and timeouts.
# That is what a bad network really looks like.
bash "$ROOT/k8s/chaos/netem.sh" add quickpizza "loss 30%"
echo "with 30% packet loss (max 3 s per request):"
for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do curl -s -o /dev/null -m 3 -w '%{http_code}/%{time_total}s ' "$URL" || true; done; echo

# ---
# Step 5: ALWAYS remove the fault, and prove it is gone. The common mistake
# is a forgotten fault that poisons every later test on that cluster.
bash "$ROOT/k8s/chaos/netem.sh" del quickpizza
echo "after cleanup:"; probe

# ---
# Step 6: the hardest fault is a dead pod. Delete one of the two pods and
# probe while Kubernetes replaces it. With two replicas and a readiness probe
# the service should keep answering.
kubectl delete "$(kubectl get pods -l app=quickpizza -o name | head -1)" --wait=false
echo "while one pod is being replaced:"
for _ in 1 2 3 4 5 6; do curl -s -o /dev/null -m 3 -w '%{http_code} ' "$URL" || true; sleep 0.5; done; echo
kubectl rollout status deploy/quickpizza --timeout=120s
