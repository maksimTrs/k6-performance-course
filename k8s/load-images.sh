#!/usr/bin/env bash
# Copies locally built images into every node of the kind cluster.
# "kind load docker-image" is the normal way. On Docker engines that use the
# containerd image store it can fail with "content digest ... not found";
# then we fall back to "docker save" piped into containerd on each node.
set -euo pipefail
CLUSTER="${CLUSTER:-k6course}"
IMAGES=("${@:-slowshop:local}")
[ $# -eq 0 ] && IMAGES=(slowshop:local slowshop-supplier:local)
for IMG in "${IMAGES[@]}"; do
  if kind load docker-image "$IMG" --name "$CLUSTER" 2>/dev/null; then
    echo "loaded $IMG with kind load"
  else
    for NODE in $(kind get nodes --name "$CLUSTER"); do
      docker save "$IMG" | docker exec -i "$NODE" ctr --namespace=k8s.io images import --all-platforms - >/dev/null
      echo "imported $IMG into $NODE with ctr"
    done
  fi
done
