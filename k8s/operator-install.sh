#!/usr/bin/env bash
# Installs the k6 Operator with Helm (run once per cluster).
# Trap: do NOT pass --namespace/--create-namespace. The chart creates the
# namespace k6-operator-system itself; with --create-namespace Helm fails with
# 'namespaces "k6-operator-system" already exists'.
set -euo pipefail
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update grafana
helm upgrade --install k6-operator grafana/k6-operator --wait --timeout 180s
kubectl -n k6-operator-system get pods
kubectl get crd | grep k6.io
