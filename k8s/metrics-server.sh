#!/usr/bin/env bash
# The HorizontalPodAutoscaler needs CPU numbers; metrics-server provides them.
# kind's kubelets use self-signed certificates, so metrics-server needs
# --kubelet-insecure-tls here (do NOT do that on a real cluster).
set -euo pipefail
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl -n kube-system patch deployment metrics-server --type=json \
  -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
kubectl -n kube-system rollout status deployment/metrics-server --timeout=180s
sleep 20
kubectl top pods | head -8
