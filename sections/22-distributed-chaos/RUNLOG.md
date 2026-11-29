# Section 22 RUNLOG (build box, 2026-11-18)

Box: 16 vCPU, 61 GB, Ubuntu 24.04, shared by ten agents while these ran (load average 8 to 14), so absolute
times are noisy. Tools: k6 v2.4.0, kind v0.34.0-alpha, kubectl v1.37.2, helm v3.22.1, Kubernetes v1.37.0 in kind,
k6-operator chart 4.7.0 (app 1.7.0), runner image `grafana/k6:2.4.0`. Scratch dir `~/k6c/a9`.

## 22.1 `bash final/01_os_tuning_check.sh`
```
WARN  open files (ulimit -n)             1024
      fix: ulimit -n 250000   (this shell only; hard limit is 1048576)
WARN  local port range                   32768-60999 (28232 ports)
      fix: sudo sysctl -w net.ipv4.ip_local_port_range='1024 65535'
PASS  tcp_tw_reuse                       2
PASS  conntrack table                    3749 used of 1048576
----
machine: 16 cores, 61 GB RAM, target: 5000 requests/second
CPU rule of thumb: 16000-32000 simple requests/second from this box
ports: without keep-alive you would need 300000 ports, you have 28232 -> keep connections open
during the run:  top -b -n1 -p $(pgrep -d, k6) | tail -3    # keep k6 under ~80% of all cores
warnings: 2
exit=1
```
After `ulimit -n 250000` in the same shell: `PASS  open files (ulimit -n)  250000`. The sysctl fix was NOT applied
on the shared box (it changes the host for everybody); the line is shown, not run.

## 22.2 install steps
kind, kubectl and helm were already on the box (setup log). Verified: `kind version`, `kubectl version --client`,
`helm version --short` (versions above). The download commands in the install file are the upstream ones and were
NOT re-run on the box (VERIFY on a clean machine during recording).
```
$ kind create cluster --config k8s/kind-config.yaml
 ✓ Joining worker nodes 🚜
Set kubectl context to "kind-k6course"
real	0m32.246s
$ kubectl apply -f k8s/quickpizza.yaml && kubectl rollout status deploy/quickpizza
deployment "quickpizza" successfully rolled out
$ curl -s -o /dev/null -w '%{http_code}\n' http://localhost:30333/ready
200
```
Tool problem: `kind load docker-image ghcr.io/grafana/quickpizza-local:latest` failed with
`ctr: content digest sha256:ab2c...: not found` (multi-platform image + Docker's containerd image store). Not
needed: the nodes pull QuickPizza from ghcr themselves. Locally built single-platform images load fine
(22.5); `k8s/load-images.sh` has a `docker save | ctr import` fallback.

## 22.3 operator + first TestRun
First attempt, the command most tutorials show, FAILED:
```
$ helm install k6-operator grafana/k6-operator --namespace k6-operator-system --create-namespace --wait
Error: INSTALLATION FAILED: 1 error occurred:
	* namespaces "k6-operator-system" already exists
```
The chart creates that namespace itself. Working command (in `k8s/operator-install.sh`):
```
$ helm upgrade --install k6-operator grafana/k6-operator --wait --timeout 180s
NAME       	NAMESPACE	REVISION	STATUS  	CHART            	APP VERSION
k6-operator	default  	1       	deployed	k6-operator-4.7.0	1.7.0
k6-operator-controller-manager-98875df8f-sl784   1/1     Running   0          12s
$ kubectl create configmap qp-load --from-file=k8s/scripts/qp-load.js
$ kubectl apply -f final/03_operator_testrun.yaml ; sleep 50 ; kubectl get testrun,pods
testrun.k6.io/qp-smoke   finished   50s
pod/qp-smoke-1-nc594             0/1     Completed   0          47s
pod/qp-smoke-initializer-hr9dh   0/1     Completed   0          50s
pod/qp-smoke-starter-x5mxr       0/1     Completed   0          45s
$ kubectl logs -l k6_cr=qp-smoke,runner=true --tail=30
    ✓ 'rate<0.01' rate=0.00%
    checks_succeeded...: 100.00% 401 out of 401
    http_req_duration..............: avg=55.94ms min=4.08ms med=56.26ms max=106.28ms p(90)=96.17ms p(95)=101.4ms
    http_req_failed................: 0.00%  0 out of 401
    http_reqs......................: 401    19.951663/s
```

## 22.4 parallelism 4, segments, one result
```
$ bash k8s/host-otlp.sh
host gateway seen from kind: 172.19.0.1
service/host-otlp created
endpointslice.discovery.k8s.io/host-otlp-1 created
$ kubectl apply -f final/04_parallelism_results.yaml
$ kubectl get pods -l k6_cr=qp-distributed -o wide     # two runners on each worker
qp-distributed-1-vk4dp   1/1   Running   10.244.2.7   k6course-worker
qp-distributed-2-8g425   1/1   Running   10.244.1.5   k6course-worker2
qp-distributed-3-z8c8p   1/1   Running   10.244.2.8   k6course-worker
qp-distributed-4-4x5hd   1/1   Running   10.244.1.6   k6course-worker2
$ kubectl get pods -l k6_cr=qp-distributed,runner=true -o jsonpath='{range .items[*]}{.spec.containers[0].command}{"\n"}{end}'
["k6","run","--quiet","--execution-segment=0:1/4","--execution-segment-sequence=0,1/4,2/4,3/4,1", ... "--tag","instance_id=1","--tag","testrun_name=qp-distributed"]
["k6","run","--quiet","--execution-segment=1/4:2/4", ...
["k6","run","--quiet","--execution-segment=2/4:3/4", ...
["k6","run","--quiet","--execution-segment=3/4:1", ...
$ bash k8s/collect-results.sh qp-distributed 3m          # final version: RATE=60, native histograms
requests per runner:
  instance_id=1                900.00
  instance_id=2                900.00
  instance_id=3                900.00
  instance_id=4                900.00
requests in total:
  all runners                  3600.00
failed requests in total:
  all runners                  0.00
p95 over ALL runners (ms):
  all runners                  122.90
p95 per runner (ms):
  instance_id=1                123.91
  instance_id=2                122.17
  instance_id=3                122.26
  instance_id=4                124.10
threshold lines from each runner's own log (each saw only its share):
[pod/qp-distributed-1-pkdnw/k6]     ✓ 'p(95)<500' p(95)=123.3ms
[pod/qp-distributed-1-pkdnw/k6]     ✓ 'rate<0.01' rate=0.00%
... (same for runners 2, 3, 4)
```
Things learned while getting there (all usable on camera):
- The operator adds `--tag instance_id=N --tag testrun_name=<name>` to every runner by itself.
- With the default fixed-bucket histograms the merged p95 in Prometheus was **216.9 ms** while every runner's own
  summary said **about 121 ms**. With `OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION=base2_exponential_bucket_histogram`
  on the runners (native histograms) the merged p95 is 122.9 ms. The lesson file sets it.
- QuickPizza with 2 pods limited to 1 CPU each could not serve 200 or 100 `POST /api/pizza` per second
  (p95 3.9 s, 30 % HTTP 500 at 200/s; p95 2.1 s at 100/s). The lesson uses 60/s.
- `kubectl delete testrun X && kubectl apply -f X.yaml` immediately after each other left the new TestRun stuck in
  stage `created` (operator log: `qp-distributed-service-3 service is not ready, hostnames: []`, 33 times in 110 s).
  Fix: `kubectl wait --for=delete pod -l k6_cr=<name>` before applying again.
- Re-using a testid mixes two runs in `collect-results.sh`. Give every run its own testid (or a short window).

## 22.5 SlowShop in the cluster
```
$ bash k8s/load-images.sh
loaded slowshop:local with kind load
loaded slowshop-supplier:local with kind load
$ kubectl apply -f final/05_slowshop_k8s.yaml && kubectl rollout status deploy/slowshop --timeout=300s
real	0m25.477s
$ curl -s localhost:30081/health ; curl -s localhost:30081/admin/faults
{"status":"ok"}{"n_plus_one":false,"missing_index":false,"small_pool":false, ... "rate_limit":false}
```
First attempt: the supplier pod crashed in a loop.
```
supplier-596494fd58-tlnqv   0/1   Error   2 (18s ago)
Exception in thread "main" java.lang.NumberFormatException: For input string: "tcp://10.96.124.39:8082"
	at SupplierStub.main(SupplierStub.java:26)
```
Cause: Kubernetes injects `SUPPLIER_PORT=tcp://<ip>:8082` for the Service named `supplier`; the stub reads
`SUPPLIER_PORT` as a number. Fix in the manifest: `enableServiceLinks: false`. (Dependency note for agent 1:
the stub could use a different variable name.)
```
$ kubectl create configmap slowshop-browse --from-file=k8s/scripts/slowshop-browse.js
$ kubectl apply -f k8s/testrun-slowshop.yaml ; sleep 60 ; kubectl get testrun slowshop-browse
slowshop-browse   finished   60s
$ bash k8s/collect-results.sh slowshop-browse 3m
requests in total:        all runners   3000.00
failed requests in total: all runners   0.00
p95 over ALL runners (ms): all runners  2.87
[pod/slowshop-browse-1-q4tvc/k6]     ✓ 'p(95)<200' p(95)=3.24ms
```

## 22.6 fault injection
xk6-disruptor status, verified:
```
$ curl -s https://raw.githubusercontent.com/grafana/xk6-disruptor/main/README.md | head -3
> [!WARNING]
> **⚠️ This repository is archived and no longer maintained by Grafana Labs.**
$ curl -s https://raw.githubusercontent.com/grafana/xk6-disruptor/main/go.mod | grep k6
	go.k6.io/k6 v1.3.0
$ xk6 build v2.4.0 --with github.com/grafana/xk6-disruptor@latest --output ./k6-disruptor-v2
INF adding dependency go.k6.io/k6/v2@v2.4.0
WRN conflicting k6 versions detected: building go.k6.io/k6/v2 but go.k6.io/k6 is also in the module graph; extensions depending on go.k6.io/k6 will not be active
ERR compiling: executing go command: exit status 1
$ xk6 build v1.3.0 --with github.com/grafana/xk6-disruptor@latest --output ./k6-disruptor-v1
k6-disruptor-v1 v1.3.0 (go1.25.4, linux/amd64)   Extensions: github.com/grafana/xk6-disruptor v0.3.17, k6/x/disruptor [js]
$ ./k6-disruptor-v1 run k8s/chaos/disruptor-legacy.js      # legacy binary against the same cluster: works
    http_req_duration..............: avg=120.37ms med=1.26ms max=304.03ms p(90)=301.33ms p(95)=301.55ms
    http_req_failed................: 4.32%  26 out of 601
```
So: not usable with k6 v2.4, still usable with a pinned k6 v1.3 build. The lesson uses netem.
```
$ bash final/06_fault_injection.sh
baseline:
0.001183s 0.000947s 0.000863s
pod/quickpizza-b64587659-cszjw: add delay 200ms -> exit 0
pod/quickpizza-b64587659-rhx8n: add delay 200ms -> exit 0
with 200 ms delay:
0.401235s 0.407832s 0.400844s
pod/quickpizza-b64587659-cszjw: add loss 30% -> exit 0
pod/quickpizza-b64587659-rhx8n: add loss 30% -> exit 0
with 30% packet loss (max 3 s per request):
200/2.481964s 200/0.000729s 200/0.000555s 200/0.000728s 200/0.206029s 200/0.201953s
after cleanup:
0.007425s 0.024806s 0.000523s
pod "quickpizza-b64587659-cszjw" deleted from default namespace
while one pod is being replaced:
000 200 200 200 200 200
deployment "quickpizza" successfully rolled out
```
Bug found and fixed after this run: `k8s/chaos/netem.sh` listed a pod that was already terminating
(`Error from server (NotFound)`); it now skips pods with a deletionTimestamp.

Second run of the same script (after the fix): the six loss probes all came back in about 1 ms
(`200/0.001053s 200/0.000770s ...`). Packet loss is random: six requests are too few to be sure of hitting it.
The lesson now sends twelve probes; expect a mix of fast answers and answers delayed by retransmits
(0.2 s, 0.4 s, sometimes seconds), and say so on camera rather than promise a number.
Third run, with twelve probes:
```
with 30% packet loss (max 3 s per request):
200/1.852992s 200/1.846479s 200/0.001120s 200/0.001291s 200/0.000871s 200/1.269241s 200/0.001136s 200/0.001113s 200/1.051740s 200/0.001895s 200/2.353913s 200/1.224560s
```
(`netem.sh` printed "del delay 200ms" / "show delay 200ms" for the del and show actions: only the label was wrong,
the default spec was echoed. Fixed afterwards and re-run: `pod/...: show -> exit 0 qdisc noqueue 0: root refcnt 2`.)

## 22.7 load plus faults
```
$ bash k8s/chaos/run-load-with-fault.sh
>>> fault on: netem delay 200ms
pod/quickpizza-b64587659-jm5g9: add delay 200ms -> exit 0
pod/quickpizza-b64587659-rwvrn: add delay 200ms -> exit 0
>>> fault off
pod/quickpizza-b64587659-jm5g9: del delay 200ms -> exit 0
pod/quickpizza-b64587659-rwvrn: del delay 200ms -> exit 0
  █ THRESHOLDS
    dropped_iterations
    ✓ 'count<10' count=0
    http_req_duration{scenario:baseline}
    ✓ 'p(95)<200' p(95)=956.69µs
    http_req_duration{scenario:fault}
    ✓ 'p(95)<1000' p(95)=201.07ms
    http_req_duration{scenario:recovery}
    ✓ 'p(95)<200' p(95)=970.54µs
    http_req_failed{scenario:baseline}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{scenario:fault}
    ✓ 'rate<0.05' rate=0.00%
    http_req_failed{scenario:recovery}
    ✓ 'rate<0.01' rate=0.00%
    ✓ status is 200
      { scenario:baseline }........: avg=664.25µs min=383.47µs med=648.35µs max=1.52ms   p(90)=882.29µs p(95)=956.69µs
      { scenario:fault }...........: avg=183.78ms min=389.47µs med=200.64ms max=425.47ms p(90)=200.94ms p(95)=201.07ms
      { scenario:recovery }........: avg=647.57µs min=376.23µs med=628.51µs max=1.28ms   p(90)=896.11µs p(95)=970.54µs
      { scenario:baseline }........: 0.00%  0 out of 601
      { scenario:fault }...........: 0.00%  0 out of 601
      { scenario:recovery }........: 0.00%  0 out of 601
    http_reqs......................: 1803   30.048781/s
    dropped_iterations.............: 0      0/s
k6 exit 0: degraded but did not fall over
$ FAULT=kill bash k8s/chaos/run-load-with-fault.sh
>>> fault on: delete one quickpizza pod
      { scenario:fault }...........: avg=627.56µs med=570.67µs max=1.28ms p(95)=965.56µs
      { scenario:fault }...........: 0.00%  0 out of 600
k6 exit 0: degraded but did not fall over
```
An earlier version started the fault 2 s before act two; the debug container needs under a second, so the
baseline act caught the fault (`✗ 'p(95)<200' p(95)=200.87ms`, exit 99). The script now starts the fault at
the act boundary. A second earlier run overlapped with the 22.4 TestRun on the same QuickPizza and failed
its baseline for that reason: do not run two tests against one target.

Assignment solution (`bash assignments/solution.sh`): 3 runners against SlowShop, 150 ms delay from second 30 to 60:
```
failed requests in total:   all runners   380.00
p95 over ALL runners (ms):  all runners   4272.01
[pod/shop-chaos-1-qcdb4/k6]     ✗ 'p(95)<200' p(95)=3.83s
[pod/shop-chaos-1-qcdb4/k6]     ✗ 'rate<0.01' rate=2.73%
```
The same kind of fault that QuickPizza shrugged off made SlowShop fall over: netem on the SlowShop pod also
delays its packets to Postgres and Redis.

## 22.8 terraform (validate only, nothing applied)
```
$ terraform version
Terraform v1.17.2
$ terraform init -input=false && terraform validate -no-color
Success! The configuration is valid.
```
VERIFY: `terraform apply` was not run (needs a Grafana Cloud stack + token; the kubernetes_manifest part
needs the cluster at plan time). The resource and argument names passed provider schema validation
(grafana/grafana and hashicorp/kubernetes, latest at the time).

# Lane 9 box rehearsal (i-0xxxxxxxxxxxxxxxx, 2026-11-19 ~00:30-01:00 UTC): every command of the section in recording order, incl. the moved lesson 'Autoscaling under a spike test' (sections/17-capacity/final/04_autoscale_spike.js). Download progress bars trimmed.
Changes after it: the install step's NodePort curl got --retry (it printed 000 right after the rollout, 200 seconds later).

```
## 23.2

$ bash 01_os_tuning_check.sh; echo exit=$?
WARN  open files (ulimit -n)             1024
      fix: ulimit -n 250000   (this shell only; hard limit is 1048576)
WARN  local port range                   32768-60999 (28232 ports)
      fix: sudo sysctl -w net.ipv4.ip_local_port_range='1024 65535'
PASS  tcp_tw_reuse                       2
PASS  conntrack table                    656 used of 1048576
----
machine: 16 cores, 61 GB RAM, target: 5000 requests/second
CPU rule of thumb: 16000-32000 simple requests/second from this box
ports: without keep-alive you would need 300000 ports, you have 28232 -> keep connections open
during the run:  top -b -n1 -p $(pgrep -d, k6) | tail -3    # keep k6 under ~80% of all cores
warnings: 2
exit=1

$ ulimit -n 250000; bash 01_os_tuning_check.sh | head -4
PASS  open files (ulimit -n)             250000
WARN  local port range                   32768-60999 (28232 ports)
      fix: sudo sysctl -w net.ipv4.ip_local_port_range='1024 65535'
PASS  tcp_tw_reuse                       2
## 23.3

$ docker version --format '{{.Server.Version}}'
29.10.0

$ curl -Lo ./kind https://kind.sigs.k8s.io/dl/latest/kind-linux-amd64 && chmod +x ./kind && sudo mv ./kind /usr/local/bin/kind

$ kind version
kind v0.34.0-alpha+4b8b4fedae60a3 go1.27.4 linux/amd64

$ curl -LO "https://dl.k8s.io/release/$(curl -Ls https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl" && chmod +x kubectl && sudo mv kubectl /usr/local/bin/kubectl

$ kubectl version --client
Client Version: v1.37.2
Kustomize Version: v5.8.1

$ curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
Helm v3.22.1 is already latest

$ helm version --short
v3.22.1+gd6c1a0e

$ time kind create cluster --config k8s/kind-config.yaml
Creating cluster "k6course" ...
 • Ensuring node image (kindest/node:v1.37.0) 🖼️  ...
 ✓ Ensuring node image (kindest/node:v1.37.0) 🖼️
 • Preparing nodes 📦 📦 📦   ...
 ✓ Preparing nodes 📦 📦 📦 
 • Writing configuration 📜  ...
 ✓ Writing configuration 📜
 • Starting control-plane 🕹️  ...
 ✓ Starting control-plane 🕹️
 • Installing CNI 🔌  ...
 ✓ Installing CNI 🔌
 • Installing StorageClass 💾  ...
 ✓ Installing StorageClass 💾
 • Joining worker nodes 🚜  ...
 ✓ Joining worker nodes 🚜
Set kubectl context to "kind-k6course"
You can now use your cluster with:

kubectl cluster-info --context kind-k6course

Have a question, bug, or feature request? Let us know! https://kind.sigs.k8s.io/#community 🙂

real	0m30.203s
user	0m1.512s
sys	0m0.921s

$ kubectl wait --for=condition=Ready node --all --timeout=180s; kubectl get nodes
node/k6course-control-plane condition met
node/k6course-worker condition met
node/k6course-worker2 condition met
NAME                     STATUS   ROLES           AGE   VERSION
k6course-control-plane   Ready    control-plane   23s   v1.37.0
k6course-worker          Ready    <none>          12s   v1.37.0
k6course-worker2         Ready    <none>          13s   v1.37.0

$ kubectl apply -f k8s/quickpizza.yaml && kubectl rollout status deploy/quickpizza --timeout=300s
deployment.apps/quickpizza created
service/quickpizza created
Waiting for deployment "quickpizza" rollout to finish: 0 of 2 updated replicas are available...
Waiting for deployment "quickpizza" rollout to finish: 1 of 2 updated replicas are available...
deployment "quickpizza" successfully rolled out

$ curl -s -o /dev/null -w '%{http_code}\n' http://localhost:30333/ready
000
## 23.4

$ bash ../../../k8s/operator-install.sh
"grafana" already exists with the same configuration, skipping
Hang tight while we grab the latest from your chart repositories...
...Successfully got an update from the "grafana" chart repository
Update Complete. ⎈Happy Helming!⎈
Release "k6-operator" does not exist. Installing it now.
NAME: k6-operator
LAST DEPLOYED: Thu Nov 19 00:33:22 2026
NAMESPACE: default
STATUS: deployed
REVISION: 1
TEST SUITE: None
NOTES:
Thank you for installing k6-operator.

Your release is named k6-operator.

To learn more about the release, try:

  $ helm status k6-operator
  $ helm get all k6-operator
NAME                                             READY   STATUS    RESTARTS   AGE
k6-operator-controller-manager-98875df8f-gfpbp   1/1     Running   0          14s
privateloadzones.k6.io   Namespaced   v1alpha1(storage)   2026-11-19T00:33:23Z
testruns.k6.io           Namespaced   v1alpha1(storage)   2026-11-19T00:33:23Z

$ kubectl create configmap qp-load --from-file=../../../k8s/scripts/qp-load.js
configmap/qp-load created

$ kubectl apply -f 03_operator_testrun.yaml; sleep 5; kubectl wait --for=jsonpath='{.status.stage}'=finished testrun/qp-smoke --timeout=240s; kubectl get testrun,pods
testrun.k6.io/qp-smoke created
testrun.k6.io/qp-smoke condition met
NAME                     STAGE      AGE   TESTRUNID
testrun.k6.io/qp-smoke   finished   33s   

NAME                             READY   STATUS      RESTARTS   AGE
pod/qp-smoke-1-6blmb             0/1     Completed   0          26s
pod/qp-smoke-initializer-7wstr   0/1     Completed   0          33s
pod/qp-smoke-starter-8vjpj       0/1     Completed   0          24s
pod/quickpizza-b64587659-2lsj4   1/1     Running     0          50s
pod/quickpizza-b64587659-2zcw4   1/1     Running     0          50s

$ kubectl logs -l k6_cr=qp-smoke,runner=true --tail=40


  █ THRESHOLDS 

    http_req_duration
    ✓ 'p(95)<500' p(95)=101.29ms

    http_req_failed
    ✓ 'rate<0.01' rate=0.00%


  █ TOTAL RESULTS 

    checks_total.......: 400     19.999241/s
    checks_succeeded...: 100.00% 400 out of 400
    checks_failed......: 0.00%   0 out of 400

    ✓ pizza is 200

    HTTP
    http_req_duration..............: avg=57.35ms min=6.08ms med=59.8ms  max=112.12ms p(90)=95.6ms  p(95)=101.29ms
      { expected_response:true }...: avg=57.35ms min=6.08ms med=59.8ms  max=112.12ms p(90)=95.6ms  p(95)=101.29ms
    http_req_failed................: 0.00%  0 out of 400
    http_reqs......................: 400    19.999241/s

    EXECUTION
    iteration_duration.............: avg=57.57ms min=6.23ms med=59.98ms max=112.6ms  p(90)=95.82ms p(95)=101.48ms
    iterations.....................: 400    19.999241/s
    vus............................: 1      min=0        max=1 
    vus_max........................: 20     min=20       max=20

    NETWORK
    data_received..................: 319 kB 16 kB/s
    data_sent......................: 90 kB  4.5 kB/s



## 23.5

$ bash ../../../k8s/host-otlp.sh
host gateway seen from kind: 172.21.0.1
service/host-otlp created
endpointslice.discovery.k8s.io/host-otlp-1 created

$ kubectl apply -f 04_parallelism_results.yaml; sleep 25; kubectl get pods -l k6_cr=qp-distributed,runner=true -o wide
testrun.k6.io/qp-distributed created
NAME                     READY   STATUS    RESTARTS   AGE   IP           NODE               NOMINATED NODE   READINESS GATES
qp-distributed-1-mkdp7   1/1     Running   0          24s   10.244.1.6   k6course-worker2   <none>           <none>
qp-distributed-2-bv5bp   1/1     Running   0          24s   10.244.2.5   k6course-worker    <none>           <none>
qp-distributed-3-5bdxq   1/1     Running   0          23s   10.244.2.6   k6course-worker    <none>           <none>
qp-distributed-4-ffdrs   1/1     Running   0          23s   10.244.1.7   k6course-worker2   <none>           <none>

$ kubectl get pods -l k6_cr=qp-distributed,runner=true -o jsonpath='{range .items[*]}{.spec.containers[0].command}{"\n"}{end}' | cut -c1-120
["k6","run","--quiet","--execution-segment=0:1/4","--execution-segment-sequence=0,1/4,2/4,3/4,1","-e","RATE=60","-e","DU
["k6","run","--quiet","--execution-segment=1/4:2/4","--execution-segment-sequence=0,1/4,2/4,3/4,1","-e","RATE=60","-e","
["k6","run","--quiet","--execution-segment=2/4:3/4","--execution-segment-sequence=0,1/4,2/4,3/4,1","-e","RATE=60","-e","
["k6","run","--quiet","--execution-segment=3/4:1","--execution-segment-sequence=0,1/4,2/4,3/4,1","-e","RATE=60","-e","DU

$ kubectl wait --for=jsonpath='{.status.stage}'=finished testrun/qp-distributed --timeout=300s; sleep 15; bash ../../../k8s/collect-results.sh qp-distributed 3m
  instance_id=3                900.00
requests in total:
  all runners                  3600.00
failed requests in total:
  all runners                  0.00
p95 over ALL runners (ms):
  all runners                  102.60
p95 per runner (ms):
  instance_id=1                102.72
  instance_id=4                102.29
  instance_id=2                101.23
  instance_id=3                103.93
threshold lines from each runner's own log (each saw only its share):
[pod/qp-distributed-2-bv5bp/k6]     ✓ 'p(95)<500' p(95)=101.44ms
[pod/qp-distributed-2-bv5bp/k6]     ✓ 'rate<0.01' rate=0.00%
[pod/qp-distributed-2-bv5bp/k6]     ✓ pizza is 200
[pod/qp-distributed-3-5bdxq/k6]     ✓ 'p(95)<500' p(95)=103.94ms
[pod/qp-distributed-3-5bdxq/k6]     ✓ 'rate<0.01' rate=0.00%
[pod/qp-distributed-3-5bdxq/k6]     ✓ pizza is 200
[pod/qp-distributed-4-ffdrs/k6]     ✓ 'p(95)<500' p(95)=102.1ms
[pod/qp-distributed-4-ffdrs/k6]     ✓ 'rate<0.01' rate=0.00%
[pod/qp-distributed-4-ffdrs/k6]     ✓ pizza is 200
[pod/qp-distributed-1-mkdp7/k6]     ✓ 'p(95)<500' p(95)=102.53ms
[pod/qp-distributed-1-mkdp7/k6]     ✓ 'rate<0.01' rate=0.00%
[pod/qp-distributed-1-mkdp7/k6]     ✓ pizza is 200
## 23.6

$ bash ../../../k8s/load-images.sh
loaded slowshop:local with kind load
loaded slowshop-supplier:local with kind load

$ kubectl apply -f 05_slowshop_k8s.yaml && kubectl rollout status deploy/slowshop --timeout=300s
deployment.apps/postgres created
service/postgres created
deployment.apps/redis created
service/redis created
deployment.apps/supplier created
service/supplier created
deployment.apps/slowshop created
service/slowshop created
Waiting for deployment "slowshop" rollout to finish: 0 of 1 updated replicas are available...
deployment "slowshop" successfully rolled out

$ curl -s localhost:30081/health; echo; curl -s localhost:30081/admin/faults; echo
{"status":"ok"}
{"n_plus_one":false,"missing_index":false,"small_pool":false,"thread_starve":false,"memory_leak":false,"slow_supplier":false,"cache_stampede":false,"lock_contention":false,"rate_limit":false}

$ kubectl create configmap slowshop-browse --from-file=../../../k8s/scripts/slowshop-browse.js
configmap/slowshop-browse created

$ kubectl apply -f ../../../k8s/testrun-slowshop.yaml && sleep 5 && kubectl wait --for=jsonpath='{.status.stage}'=finished testrun/slowshop-browse --timeout=240s; sleep 15; bash ../../../k8s/collect-results.sh slowshop-browse 3m
testrun.k6.io/slowshop-browse created
testrun.k6.io/slowshop-browse condition met
requests per runner:
  instance_id=1                1502.00
  instance_id=2                1500.00
requests in total:
  all runners                  3002.00
failed requests in total:
  all runners                  0.00
p95 over ALL runners (ms):
  all runners                  3.55
p95 per runner (ms):
  instance_id=1                3.47
  instance_id=2                3.61
threshold lines from each runner's own log (each saw only its share):
[pod/slowshop-browse-1-qjj5z/k6]     ✓ 'p(95)<200' p(95)=3.8ms
[pod/slowshop-browse-1-qjj5z/k6]     ✓ 'p(95)<200' p(95)=2.64ms
[pod/slowshop-browse-1-qjj5z/k6]     ✓ 'rate<0.01' rate=0.00%
[pod/slowshop-browse-1-qjj5z/k6]     ✓ list is 200
[pod/slowshop-browse-1-qjj5z/k6]     ✓ product is 200
[pod/slowshop-browse-2-wm76g/k6]     ✓ 'p(95)<200' p(95)=4.05ms
[pod/slowshop-browse-2-wm76g/k6]     ✓ 'p(95)<200' p(95)=2.72ms
[pod/slowshop-browse-2-wm76g/k6]     ✓ 'rate<0.01' rate=0.00%
[pod/slowshop-browse-2-wm76g/k6]     ✓ list is 200
[pod/slowshop-browse-2-wm76g/k6]     ✓ product is 200
## 23.7

$ curl -s https://raw.githubusercontent.com/grafana/xk6-disruptor/main/README.md | head -3
> [!WARNING]
> **⚠️ This repository is archived and no longer maintained by Grafana Labs.**
> 

$ curl -s https://raw.githubusercontent.com/grafana/xk6-disruptor/main/go.mod | grep k6
module github.com/grafana/xk6-disruptor
	go.k6.io/k6 v1.3.0
	github.com/mstoykov/k6-taskqueue-lib v0.1.3 // indirect

$ bash 06_fault_injection.sh
baseline:
0.001957s 0.001511s 0.001190s 
pod/quickpizza-b64587659-2lsj4: add delay 200ms -> exit 0 
pod/quickpizza-b64587659-2zcw4: add delay 200ms -> exit 0 
with 200 ms delay:
0.401614s 0.401319s 0.401641s 
pod/quickpizza-b64587659-2lsj4: add loss 30% -> exit 0 
pod/quickpizza-b64587659-2zcw4: add loss 30% -> exit 0 
with 30% packet loss (max 3 s per request):
200/0.001350s 200/0.001068s 200/0.001184s 200/0.000799s 200/0.001008s 200/0.000755s 200/0.000671s 200/2.044520s 200/0.001022s 200/0.000710s 200/1.007674s 200/0.001034s 
pod/quickpizza-b64587659-2lsj4: del -> exit 0 
pod/quickpizza-b64587659-2zcw4: del -> exit 0 
after cleanup:
0.001002s 0.000989s 0.000799s 
pod "quickpizza-b64587659-2lsj4" deleted from default namespace
while one pod is being replaced:
000 200 200 200 200 200 
deployment "quickpizza" successfully rolled out
## 23.8

$ bash ../../../k8s/chaos/run-load-with-fault.sh

    http_req_failed{scenario:baseline}
    ✓ 'rate<0.01' rate=0.00%

    http_req_failed{scenario:fault}
    ✓ 'rate<0.05' rate=0.00%

    http_req_failed{scenario:recovery}
    ✓ 'rate<0.01' rate=0.00%


  █ TOTAL RESULTS 

    checks_total.......: 1802    30.032025/s
    checks_succeeded...: 100.00% 1802 out of 1802
    checks_failed......: 0.00%   0 out of 1802

    ✓ status is 200

    HTTP
    http_req_duration..............: avg=61.79ms min=433.79µs med=1.15ms   max=422.92ms p(90)=201.19ms p(95)=201.32ms
      { expected_response:true }...: avg=61.79ms min=433.79µs med=1.15ms   max=422.92ms p(90)=201.19ms p(95)=201.32ms
      { scenario:baseline }........: avg=1.05ms  min=433.79µs med=1.04ms   max=1.77ms   p(90)=1.32ms   p(95)=1.38ms  
      { scenario:fault }...........: avg=183.2ms min=596.25µs med=201.07ms max=422.92ms p(90)=201.39ms p(95)=201.5ms 
      { scenario:recovery }........: avg=1.03ms  min=501.39µs med=1.01ms   max=8.89ms   p(90)=1.3ms    p(95)=1.39ms  
    http_req_failed................: 0.00%  0 out of 1802
      { scenario:baseline }........: 0.00%  0 out of 600
      { scenario:fault }...........: 0.00%  0 out of 601
      { scenario:recovery }........: 0.00%  0 out of 601
    http_reqs......................: 1802   30.032025/s

    EXECUTION
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=61.97ms min=574.02µs med=1.33ms   max=423.1ms  p(90)=201.37ms p(95)=201.5ms 
    iterations.....................: 1802   30.032025/s
    vus............................: 0      min=0         max=9 
    vus_max........................: 90     min=90        max=90

    NETWORK
    data_received..................: 1.1 MB 19 kB/s
    data_sent......................: 146 kB 2.4 kB/s



k6 exit 0: degraded but did not fall over

$ FAULT=kill bash ../../../k8s/chaos/run-load-with-fault.sh
    checks_failed......: 0.00%   0 out of 1802

    ✓ status is 200

    HTTP
    http_req_duration..............: avg=1.02ms   min=449.15µs med=1.01ms  max=2.72ms  p(90)=1.33ms p(95)=1.42ms
      { expected_response:true }...: avg=1.02ms   min=449.15µs med=1.01ms  max=2.72ms  p(90)=1.33ms p(95)=1.42ms
      { scenario:baseline }........: avg=1.05ms   min=533.25µs med=1.03ms  max=2.72ms  p(90)=1.35ms p(95)=1.43ms
      { scenario:fault }...........: avg=975.81µs min=449.15µs med=961.1µs max=1.6ms   p(90)=1.28ms p(95)=1.37ms
      { scenario:recovery }........: avg=1.05ms   min=479.76µs med=1.05ms  max=1.77ms  p(90)=1.36ms p(95)=1.43ms
    http_req_failed................: 0.00%  0 out of 1802
      { scenario:baseline }........: 0.00%  0 out of 601
      { scenario:fault }...........: 0.00%  0 out of 600
      { scenario:recovery }........: 0.00%  0 out of 601
    http_reqs......................: 1802   30.032302/s

    EXECUTION
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=1.2ms    min=551.73µs med=1.19ms  max=12.46ms p(90)=1.52ms p(95)=1.61ms
    iterations.....................: 1802   30.032302/s
    vus............................: 0      min=0         max=0 
    vus_max........................: 90     min=90        max=90

    NETWORK
    data_received..................: 1.1 MB 19 kB/s
    data_sent......................: 146 kB 2.4 kB/s



k6 exit 0: degraded but did not fall over
## 23.9

$ cd /tmp/tf-check/sections/x/y && terraform init -input=false && terraform validate
- Finding hashicorp/kubernetes versions matching ">= 2.30.0"...
- Installing grafana/grafana v4.55.0...
- Installed grafana/grafana v4.55.0 (signed by a HashiCorp partner, key ID 570AA42029AE241A)
- Installing hashicorp/kubernetes v3.5.0...
- Installed hashicorp/kubernetes v3.5.0 (signed by HashiCorp)
Partner and community providers are signed by their developers.
If you'd like to know more about provider signing, you can read about it here:
https://developer.hashicorp.com/terraform/cli/plugins/signing

Terraform has created a lock file .terraform.lock.hcl to record the provider
selections it made above. Include this file in your version control repository
so that Terraform can guarantee to make the same selections by default when
you run "terraform init" in the future.

Terraform has been successfully initialized!

You may now begin working with Terraform. Try running "terraform plan" to see
any changes that are required for your infrastructure. All Terraform commands
should now work.

If you ever set or change modules or backend configuration for Terraform,
rerun this command to reinitialize your working directory. If you forget, other
commands will detect it and remind you to do so if necessary.
Success! The configuration is valid.

## 23.10

$ bash ../../../k8s/metrics-server.sh
serviceaccount/metrics-server created
clusterrole.rbac.authorization.k8s.io/system:aggregated-metrics-reader created
clusterrole.rbac.authorization.k8s.io/system:metrics-server created
rolebinding.rbac.authorization.k8s.io/metrics-server-auth-reader created
clusterrolebinding.rbac.authorization.k8s.io/metrics-server:system:auth-delegator created
clusterrolebinding.rbac.authorization.k8s.io/system:metrics-server created
service/metrics-server created
deployment.apps/metrics-server created
apiservice.apiregistration.k8s.io/v1beta1.metrics.k8s.io created
deployment.apps/metrics-server patched
Waiting for deployment "metrics-server" rollout to finish: 1 old replicas are pending termination...
Waiting for deployment "metrics-server" rollout to finish: 1 old replicas are pending termination...
Waiting for deployment "metrics-server" rollout to finish: 1 old replicas are pending termination...
deployment "metrics-server" successfully rolled out
NAME                         CPU(cores)   MEMORY(bytes)   
postgres-858fb4c5cb-fhzdn    9m           91Mi            
quickpizza-b64587659-kxhn5   1m           10Mi            
quickpizza-b64587659-zblsz   1m           8Mi             
redis-97d794f54-2vw77        3m           3Mi             
slowshop-7548bf7dfb-xg7v6    3m           363Mi           
supplier-6696cb966b-7lsdr    2m           29Mi            

$ kubectl apply -f ../../../k8s/hpa.yaml && kubectl get hpa slowshop
horizontalpodautoscaler.autoscaling/slowshop created
NAME       REFERENCE             TARGETS       MINPODS   MAXPODS   REPLICAS   AGE
slowshop   Deployment/slowshop   cpu: 0%/60%   1         4         1          0s

$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=autoscale-l9 04_autoscale_spike.js
    ✓ 'rate<0.05' rate=0.00%


  █ TOTAL RESULTS 

    checks_total.......: 246797  1073.027514/s
    checks_succeeded...: 100.00% 246797 out of 246797
    checks_failed......: 0.00%   0 out of 246797

    ✓ status is 200

    HTTP
    http_req_duration..............: avg=8.33ms min=1.06ms med=1.89ms max=870.66ms p(90)=3.26ms p(95)=46.51ms
      { expected_response:true }...: avg=8.33ms min=1.06ms med=1.89ms max=870.66ms p(90)=3.26ms p(95)=46.51ms
    http_req_failed................: 0.00%  0 out of 246797
    http_reqs......................: 246797 1073.027514/s

    EXECUTION
    dropped_iterations.............: 202    0.878258/s
    iteration_duration.............: avg=8.42ms min=1.13ms med=1.99ms max=870.7ms  p(90)=3.39ms p(95)=46.6ms 
    iterations.....................: 246797 1073.027514/s
    vus............................: 1      min=0           max=184
    vus_max........................: 250    min=100         max=250

    NETWORK
    data_received..................: 1.5 GB 6.5 MB/s
    data_sent......................: 24 MB  106 kB/s




t=  0s  cpu:0%/60% min=1 max=4 replicas=1  ready=1
t=  6s  cpu:0%/60% min=1 max=4 replicas=1  ready=1
t= 11s  cpu:0%/60% min=1 max=4 replicas=1  ready=1
t= 16s  cpu:0%/60% min=1 max=4 replicas=1  ready=1
t= 21s  cpu:0%/60% min=1 max=4 replicas=1  ready=1
t= 26s  cpu:0%/60% min=1 max=4 replicas=1  ready=1
t= 31s  cpu:16%/60% min=1 max=4 replicas=1  ready=1
t= 36s  cpu:16%/60% min=1 max=4 replicas=1  ready=1
t= 41s  cpu:16%/60% min=1 max=4 replicas=1  ready=1
t= 46s  cpu:25%/60% min=1 max=4 replicas=1  ready=1
t= 51s  cpu:25%/60% min=1 max=4 replicas=1  ready=1
t= 56s  cpu:25%/60% min=1 max=4 replicas=1  ready=1
t= 62s  cpu:62%/60% min=1 max=4 replicas=1  ready=1
t= 67s  cpu:62%/60% min=1 max=4 replicas=1  ready=1
t= 72s  cpu:62%/60% min=1 max=4 replicas=1  ready=1
t= 77s  cpu:192%/60% min=1 max=4 replicas=1  ready=1
t= 82s  cpu:192%/60% min=1 max=4 replicas=1  ready=1
t= 87s  cpu:192%/60% min=1 max=4 replicas=1  ready=1
t= 92s  cpu:120%/60% min=1 max=4 replicas=4  ready=4
t= 97s  cpu:120%/60% min=1 max=4 replicas=4  ready=4
t=102s  cpu:120%/60% min=1 max=4 replicas=4  ready=4
t=108s  cpu:125%/60% min=1 max=4 replicas=4  ready=4
t=113s  cpu:125%/60% min=1 max=4 replicas=4  ready=4
t=118s  cpu:125%/60% min=1 max=4 replicas=4  ready=4
t=123s  cpu:79%/60% min=1 max=4 replicas=4  ready=4
t=128s  cpu:79%/60% min=1 max=4 replicas=4  ready=4
t=133s  cpu:79%/60% min=1 max=4 replicas=4  ready=4
t=138s  cpu:89%/60% min=1 max=4 replicas=4  ready=4
t=143s  cpu:89%/60% min=1 max=4 replicas=4  ready=4
t=148s  cpu:89%/60% min=1 max=4 replicas=4  ready=4
t=153s  cpu:57%/60% min=1 max=4 replicas=4  ready=4
t=159s  cpu:57%/60% min=1 max=4 replicas=4  ready=4
t=164s  cpu:57%/60% min=1 max=4 replicas=4  ready=4
t=169s  cpu:41%/60% min=1 max=4 replicas=4  ready=4
t=174s  cpu:41%/60% min=1 max=4 replicas=4  ready=4
t=179s  cpu:41%/60% min=1 max=4 replicas=4  ready=4
t=184s  cpu:32%/60% min=1 max=4 replicas=4  ready=4
t=189s  cpu:32%/60% min=1 max=4 replicas=4  ready=4
t=194s  cpu:32%/60% min=1 max=4 replicas=4  ready=4
t=199s  cpu:32%/60% min=1 max=4 replicas=4  ready=4
t=204s  cpu:32%/60% min=1 max=4 replicas=4  ready=4
t=210s  cpu:32%/60% min=1 max=4 replicas=4  ready=4
t=215s  cpu:27%/60% min=1 max=4 replicas=4  ready=3
t=220s  cpu:27%/60% min=1 max=4 replicas=4  ready=3
t=225s  cpu:27%/60% min=1 max=4 replicas=4  ready=3
t=230s  cpu:13%/60% min=1 max=4 replicas=3  ready=3
t=235s  cpu:13%/60% min=1 max=4 replicas=3  ready=3
t=240s  cpu:13%/60% min=1 max=4 replicas=3  ready=3
t=245s  cpu:5%/60% min=1 max=4 replicas=3  ready=3
t=250s  cpu:5%/60% min=1 max=4 replicas=3  ready=3
## end
```

## 2026-11-20 lane 9 re-plan additions (run on the lane-9 box, m7i.4xlarge, kubectl v1.37.2)
- 22.1 (new 23.2) `01_time_wait_demo.js` (20 VUs, 10 s, QuickPizza on :3333):
  `--no-connection-reuse`: 186,163 requests, 0.00% failed, then `ss -Htan state time-wait | wc -l` = 25,865
  (local port range 32768-60999 = 28,232 ports). With reuse (default): 403,748 requests, TIME_WAIT count 41.
  Open files already 1048576 on this box (PASS); only the port range is a WARN; exit=1.
- 22.3 (new 23.4) `kubectl get testrun,pods -w` fails on kubectl 1.37: "error: you may only specify a single
  resource type". Watch the pods (`kubectl get pods -l k6_cr=qp-smoke -w`), then `kubectl get testrun qp-smoke`
  (STAGE finished). Controller log for the run: stage created -> started -> stopped -> finished, plus "starter job".
- 22.7 (new 23.8) `run-load-with-fault.sh 'loss 30%'`: fault p95 414 ms, 0.33% failed -> thresholds PASS.
  `run-load-with-fault.sh 'loss 60%'`: fault p95=3s (timeout), failed 9.31% -> both fault thresholds FAIL, exit 99.
  The lesson uses 60%.
