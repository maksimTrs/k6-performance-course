# Every command and query shown on screen in this section, by lesson

## kind, kubectl, Helm install
See `02_kind_kubectl_helm.install.md` (each command in order).

## k6 Operator and the TestRun resource
`bash ../../../k8s/operator-install.sh` · `kubectl create configmap qp-load --from-file=../../../k8s/scripts/qp-load.js` ·
`kubectl apply -f 03_operator_testrun.yaml` · `kubectl get pods -l k6_cr=qp-smoke -w   (then: kubectl get testrun qp-smoke)` · `kubectl logs -l k6_cr=qp-smoke,runner=true --tail=40`

## Parallelism, segments, collecting results
`bash ../../../k8s/host-otlp.sh` · `kubectl apply -f 04_parallelism_results.yaml` ·
`kubectl get pods -l k6_cr=qp-distributed,runner=true -o wide` ·
`kubectl get pods -l k6_cr=qp-distributed,runner=true -o jsonpath='{range .items[*]}{.spec.containers[0].command}{"\n"}{end}'` ·
`kubectl wait --for=jsonpath='{.status.stage}'=finished testrun/qp-distributed --timeout=300s` ·
`bash ../../../k8s/collect-results.sh qp-distributed 3m` · dashboard `k6 test run` with testid `qp-distributed`

## SlowShop on Kubernetes
`bash ../../../k8s/load-images.sh` · `kubectl apply -f 05_slowshop_k8s.yaml && kubectl rollout status deploy/slowshop --timeout=300s` ·
`curl -s localhost:30081/health; curl -s localhost:30081/admin/faults` ·
`kubectl create configmap slowshop-browse --from-file=../../../k8s/scripts/slowshop-browse.js` ·
`kubectl apply -f ../../../k8s/testrun-slowshop.yaml` (TestRun file: `k8s/testrun-slowshop.yaml`) · `bash ../../../k8s/collect-results.sh slowshop-browse 3m`

## Fault injection on a service
`curl -s https://raw.githubusercontent.com/grafana/xk6-disruptor/main/README.md | head -3` ·
`curl -s https://raw.githubusercontent.com/grafana/xk6-disruptor/main/go.mod | grep k6` · `bash 06_fault_injection.sh` (uses `k8s/chaos/netem.sh`)

## Load plus faults
`bash ../../../k8s/chaos/run-load-with-fault.sh` · `FAULT=kill bash ../../../k8s/chaos/run-load-with-fault.sh`

## Terraform
`terraform init -input=false && terraform validate` (in a copy of the folder)

## Autoscaling under a spike test (code in sections/17-capacity)
`bash k8s/metrics-server.sh` · `kubectl apply -f k8s/hpa.yaml && kubectl get hpa slowshop` ·
`bash k8s/watch-hpa.sh 260 > /tmp/hpa-watch.log 2>&1 &` ·
`source stack/observability/k6-otel.env && k6 run -o opentelemetry --tag testid=<testid> sections/17-capacity/final/04_autoscale_spike.js` ·
dashboard `k6 test run` with that testid
