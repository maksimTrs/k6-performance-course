# Extra installs on the build box: agent 9 (k8s, sections 16, 17, 22, 25, capstone)

Nothing was installed system-wide. Everything below lives under `~/k6c/a9/` or inside the kind cluster.

```bash
# Terraform (only for `terraform validate` in lesson 22.8), into the agent's own bin dir
mkdir -p ~/k6c/a9/bin && cd ~/k6c/a9/bin
V=$(curl -s https://checkpoint-api.hashicorp.com/v1/check/terraform | python3 -c 'import sys,json;print(json.load(sys.stdin)["current_version"])')   # 1.17.2
curl -sLo tf.zip "https://releases.hashicorp.com/terraform/$V/terraform_${V}_linux_amd64.zip" && unzip -oq tf.zip terraform && rm tf.zip

# kind cluster (name k6course) and what runs in it
kind create cluster --config k8s/kind-config.yaml
helm repo add grafana https://grafana.github.io/helm-charts && helm repo update grafana
helm upgrade --install k6-operator grafana/k6-operator --wait --timeout 180s      # chart 4.7.0, operator 1.7.0
bash k8s/metrics-server.sh                                                        # metrics-server + --kubelet-insecure-tls
bash k8s/load-images.sh                                                           # slowshop:local, slowshop-supplier:local into the nodes

# legacy xk6-disruptor binary, only to prove the "works on k6 v1.3, not on v2.4" statement
mkdir -p ~/k6c/a9/disruptor && cd ~/k6c/a9/disruptor
xk6 build v2.4.0 --with github.com/grafana/xk6-disruptor@latest --output ./k6-disruptor-v2    # FAILS to compile
xk6 build v1.3.0 --with github.com/grafana/xk6-disruptor@latest --output ./k6-disruptor-v1    # works

# images pulled by the lessons: nicolaka/netshoot:v0.14 (netem debug container), nginx:1.27-alpine (capacity lab),
# registry.k8s.io/metrics-server, ghcr.io/grafana/k6-operator, grafana/k6:2.4.0 (inside kind)

# docker compose project of the capacity lab (own ports 18091/18092)
docker compose -p a9cap -f sections/17-capacity/scale/compose.yaml up -d
```

Clean up: `kind delete cluster --name k6course`; `docker compose -p a9cap -f sections/17-capacity/scale/compose.yaml down -v`.
