#!/usr/bin/env bash
# Gives the cluster a stable name for the OTLP receiver that runs on the HOST
# (the shared observability stack, port 4317).
# Pods cannot use "localhost": inside a pod that is the pod itself.
# kind nodes are Docker containers on the network "kind"; the host is the
# gateway of that network. We publish that address as Service "host-otlp".
set -euo pipefail
GW=$(docker network inspect kind -f '{{range .IPAM.Config}}{{println .Gateway}}{{end}}' | grep -v : | head -1)
echo "host gateway seen from kind: $GW"
kubectl apply -f - <<YAML
apiVersion: v1
kind: Service
metadata: { name: host-otlp }
spec:
  ports:
    - { name: otlp-grpc, port: 4317, targetPort: 4317 }
---
apiVersion: discovery.k8s.io/v1
kind: EndpointSlice
metadata:
  name: host-otlp-1
  labels: { kubernetes.io/service-name: host-otlp }
addressType: IPv4
ports:
  - { name: otlp-grpc, port: 4317, protocol: TCP }
endpoints:
  - addresses: ["$GW"]
YAML
