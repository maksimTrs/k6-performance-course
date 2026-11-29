#!/usr/bin/env bash
# Network faults on the pods of one app, without any k6 extension.
# Usage: bash k8s/chaos/netem.sh add  <app-label> "delay 200ms"
#        bash k8s/chaos/netem.sh add  <app-label> "loss 20%"
#        bash k8s/chaos/netem.sh del  <app-label>
#        bash k8s/chaos/netem.sh show <app-label>
# How: an ephemeral debug container joins the pod's network namespace with
# NET_ADMIN (kubectl debug --profile=netadmin) and runs "tc ... netem".
# The rule lives in the pod's network namespace, so it stays after the debug
# container exits and disappears when the pod is deleted.
set -euo pipefail
ACTION="${1:?add|del|show}"; APP="${2:?app label value}"; SPEC="${3:-delay 200ms}"
IMAGE="${NETEM_IMAGE:-nicolaka/netshoot:v0.14}"
case "$ACTION" in
  add)  CMD="tc qdisc replace dev eth0 root netem $SPEC" ;;
  del)  CMD="tc qdisc del dev eth0 root" ;;
  show) CMD="tc qdisc show dev eth0" ;;
  *) echo "unknown action $ACTION"; exit 2 ;;
esac
# only pods that are running and not already being deleted
PODS=$(kubectl get pods -l "app=$APP" -o jsonpath='{range .items[?(@.status.phase=="Running")]}{.metadata.deletionTimestamp}{" pod/"}{.metadata.name}{"\n"}{end}' | awk 'NF==1 {print $1}')
for POD in $PODS; do
  NAME="netem-$(date +%s%N | tail -c 9)"
  kubectl debug "$POD" --image="$IMAGE" --profile=netadmin --container="$NAME" --quiet -- sh -c "$CMD" >/dev/null
  # wait for the short-lived container to finish, then print what it printed
  for _ in $(seq 1 60); do
    STATE=$(kubectl get "$POD" -o jsonpath="{.status.ephemeralContainerStatuses[?(@.name=='$NAME')].state.terminated.exitCode}")
    [ -n "$STATE" ] && break; sleep 0.5
  done
  [ "$ACTION" = add ] && WHAT="add $SPEC" || WHAT="$ACTION"
  echo "$POD: $WHAT -> exit ${STATE:-?} $(kubectl logs "$POD" -c "$NAME" 2>/dev/null | tr '\n' ' ')"
done
