# Section 14 run log

Produced by `verify.sh` on the build box on 2026-11-18 19:48 UTC. Every block is a real command and
the real tail of its output. k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64).
Stack: Grafana 13.3.1, Prometheus 3.16.0.

## 14.2 The stack in one compose file

```console
$ docker compose -p obs ps --format "table {{.Service}}\t{{.Status}}"
SERVICE             STATUS
alloy               Up 55 minutes
cadvisor            Up 55 minutes (healthy)
grafana             Up 55 minutes
loki                Up 51 minutes
node-exporter       Up 55 minutes
postgres-exporter   Up 55 minutes
process-exporter    Up 55 minutes
prometheus          Up About a minute
pyroscope           Up 55 minutes
redis-exporter      Up 55 minutes
tempo               Up 46 minutes
```

```console
$ curl -s localhost:3000/api/health | tr -d "\n "; echo
{"database":"ok","version":"13.3.1","commit":"da3aa3ff574e7dbbf808c66b6daa744defed0441"}
```

```console
$ for u in localhost:9090/-/ready localhost:3100/ready localhost:3200/ready localhost:4040/ready localhost:12345/-/ready; do echo "$u -> $(curl -s $u | head -c 60)"; done
localhost:9090/-/ready -> Prometheus Server is Ready.
localhost:3100/ready -> Ingester not ready: waiting for 15s after being ready
localhost:3200/ready -> ready
localhost:4040/ready -> Ingester not ready: waiting for 15s after being ready (the w
localhost:12345/-/ready -> Alloy is ready.
```

```console
$ curl -s localhost:9090/api/v1/targets | python3 -c "import json,sys; [print(t['labels']['job'].ljust(20), t['health']) for t in json.load(sys.stdin)['data']['activeTargets']]"
alloy                up
cadvisor             up
grafana              up
loki                 up
node                 up
postgres             up
process              up
prometheus           up
pyroscope            up
redis                up
slowshop-actuator    up
slowshop-actuator    up
tempo                up
```

```console
$ curl -s localhost:3000/api/datasources | python3 -c "import json,sys; [print(d['name'].ljust(12), d['type']) for d in json.load(sys.stdin)]"
Loki         loki
Prometheus   prometheus
Pyroscope    grafana-pyroscope-datasource
Tempo        tempo
```

```console
$ curl -s 'localhost:3000/api/search?type=dash-db' | python3 -c "import json,sys; [print(d['title']) for d in json.load(sys.stdin)]"
Database (Postgres)
Host and containers
k6 test run
Load generator health
Redis
SlowShop service
```

Screenshot `screens/02_dashboards_folder.png` (38604 bytes)

Screenshot `screens/02_alloy_pipeline.png` (122418 bytes)

Screenshot `screens/02_prometheus_targets.png` (164171 bytes)


## 14.3 k6 metrics over OpenTelemetry to Prometheus

```console
$ K6_OTEL_GRPC_EXPORTER_ENDPOINT=localhost:4317 K6_OTEL_GRPC_EXPORTER_INSECURE=true K6_OTEL_METRIC_PREFIX=k6_ K6_OTEL_EXPORT_INTERVAL=5s k6 run -o opentelemetry --tag testid=otel-first-run 03_otel_output.js

    checks_total.......: 432     13.906508/s
    checks_succeeded...: 100.00% 432 out of 432
    checks_failed......: 0.00%   0 out of 432

    ✓ quotes: status 200
    ✓ names: status 200
    ✓ pizza: status 200

    CUSTOM
    pizzas_ordered.................: 144    4.635503/s
    quote_time.....................: avg=811.84µs min=313.99µs med=656.15µs max=5.53ms   p(90)=1.03ms  p(95)=1.23ms 

    HTTP
    http_req_duration..............: avg=22.19ms  min=237.84µs med=741.7µs  max=122.49ms p(90)=86.93ms p(95)=98.61ms
      { expected_response:true }...: avg=22.19ms  min=237.84µs med=741.7µs  max=122.49ms p(90)=86.93ms p(95)=98.61ms
    http_req_failed................: 0.00%  0 out of 432
    http_reqs......................: 432    13.906508/s

    EXECUTION
    iteration_duration.............: avg=1.06s    min=1.01s    med=1.06s    max=1.12s    p(90)=1.1s    p(95)=1.11s  
    iterations.....................: 144    4.635503/s
    vus............................: 2      min=2        max=5
    vus_max........................: 5      min=5        max=5

    NETWORK
    data_received..................: 257 kB 8.3 kB/s
    data_sent......................: 55 kB  1.8 kB/s




running (0m31.1s), 0/5 VUs, 144 complete and 0 interrupted iterations
default ✓ [ 100% ] 5 VUs  30s
```

```console
$ ./03_what_arrived.sh otel-first-run
== metric names for testid=otel-first-run
k6_checks_total
k6_data_received_bytes_total
k6_data_sent_bytes_total
k6_http_req_blocked_milliseconds_bucket
k6_http_req_blocked_milliseconds_count
k6_http_req_blocked_milliseconds_sum
k6_http_req_connecting_milliseconds_bucket
k6_http_req_connecting_milliseconds_count
k6_http_req_connecting_milliseconds_sum
k6_http_req_duration_milliseconds_bucket
k6_http_req_duration_milliseconds_count
k6_http_req_duration_milliseconds_sum
k6_http_req_failed_total
k6_http_req_receiving_milliseconds_bucket
k6_http_req_receiving_milliseconds_count
k6_http_req_receiving_milliseconds_sum
k6_http_req_sending_milliseconds_bucket
k6_http_req_sending_milliseconds_count
k6_http_req_sending_milliseconds_sum
k6_http_req_tls_handshaking_milliseconds_bucket
k6_http_req_tls_handshaking_milliseconds_count
k6_http_req_tls_handshaking_milliseconds_sum
k6_http_req_waiting_milliseconds_bucket
k6_http_req_waiting_milliseconds_count
k6_http_req_waiting_milliseconds_sum
k6_http_reqs_total
k6_iteration_duration_milliseconds_bucket
k6_iteration_duration_milliseconds_count
k6_iteration_duration_milliseconds_sum
k6_iterations_total
k6_pizzas_ordered_total
k6_quote_time_milliseconds_bucket
k6_quote_time_milliseconds_count
k6_quote_time_milliseconds_sum
k6_vus
k6_vus_max

== labels on k6_http_reqs_total
{'__name__': 'k6_http_reqs_total', 'expected_response': 'true', 'job': 'k6', 'method': 'GET', 'name': 'GET /api/names', 'proto': 'HTTP/1.1', 'scenario': 'default', 'service_name': 'k6', 'ser
{'__name__': 'k6_http_reqs_total', 'expected_response': 'true', 'job': 'k6', 'method': 'GET', 'name': 'GET /api/quotes', 'proto': 'HTTP/1.1', 'scenario': 'default', 'service_name': 'k6', 'se
{'__name__': 'k6_http_reqs_total', 'expected_response': 'true', 'job': 'k6', 'method': 'POST', 'name': 'POST /api/pizza', 'proto': 'HTTP/1.1', 'scenario': 'default', 'service_name': 'k6', 's

== http_req_failed by condition
{'condition': 'zero'} => 432

== http_req_duration buckets (le = less than or equal, in ms)
  le=0        0
  le=5        283
  le=10       288
  le=25       301
  le=50       340
  le=75       373
  le=100      412
  le=250      432
  le=500      432
  le=750      432
  le=1000     432
  le=2500     432
  le=5000     432
  le=7500     432
  le=10000    432
  le=inf      432
```

Screenshot `screens/03_explore_k6_http_reqs.png` (91894 bytes)

Screenshot `screens/03_k6_dashboard_first_run.png` (189798 bytes)


## 14.4 InfluxDB and Prometheus remote write: deprecated, and how to migrate

```console
$ ./04_deprecated_outputs.sh
== 1. the old InfluxDB output
time="2026-11-18T19:49:54Z" level=warning msg="influxdb output has been deprecated and is planned for removal in k6 v3. We recommend using opentelemetry for all your metrics output."
points stored in InfluxDB:
{"results":[{"statement_id":0,"series":[{"name":"http_reqs","columns":["time","count"],"values":[["1970-01-01T00:00:00Z",120]]}]}]}


== 2. the old Prometheus remote-write output
time="2026-11-18T19:50:04Z" level=warning msg="experimental-prometheus-rw output has been deprecated and is planned for removal in k6 v3. We recommend using opentelemetry for all your metric
k6_http_req_duration_p99, worst request name (ms): 1.3908066899999991

== 3. the same run through OpenTelemetry
(no warnings)

== 4. the same question, old query and new query
old  max(k6_http_req_duration_p99) * 1000                    = 1.3908066899999991 ms
new  histogram_quantile(0.99, ..._milliseconds_bucket)       = 4.95 ms
old  k6_http_req_failed_rate                                 = 0
new  failed_total{condition=nonzero} / failed_total           = 0
```


## 14.5 Native histograms for accurate percentiles

```console
$ ./05_compare_percentiles.sh
== run 1: default (classic buckets)
K6_EXACT p50=120.7 p95=121.1 p99=121.3 (ms, computed by k6 from every sample)
series:      k6_http_req_duration_milliseconds_bucket, k6_http_req_duration_milliseconds_count, k6_http_req_duration_milliseconds_sum
Prometheus p95: 242.5 ms

== run 2: --features native-histograms with the OpenTelemetry output
FEATURE                LIFECYCLE      DESCRIPTION
async-metric-context   Experimental   Propagate metric context through asynchronous operations
freeze-env             Experimental   Freeze __ENV object to prevent modifications from JS code
merge-run-tags         Experimental   Merge run tags across config layers instead of replacing
native-histograms      Experimental   Use native histograms for trend metrics
native-tracing         Experimental   Trace the test run, scenarios, VUs and iterations as spans
time="2026-11-18T19:50:44Z" level=info msg="Experimental feature enabled" feature=native-histograms lifecycle=experimental
K6_EXACT p50=120.7 p95=121.1 p99=121.2 (ms, computed by k6 from every sample)
series:      k6_http_req_duration_milliseconds_bucket, k6_http_req_duration_milliseconds_count, k6_http_req_duration_milliseconds_sum
Prometheus p95: 242.5 ms

== run 3: exponential histograms (native histograms in Prometheus)
K6_EXACT p50=120.8 p95=121.1 p99=121.2 (ms, computed by k6 from every sample)
series:      k6_http_req_duration_milliseconds
Prometheus p95: 121.2 ms
Prometheus p99: 121.3 ms

testids for Grafana: hist-classic-195031  hist-flag-195031  hist-native-195031
```

Viewer sees: the same 121 ms test reported as about 242 ms from classic buckets and about 122 ms from a native histogram.

Screenshot `screens/05_classic_buckets_run.png` (251557 bytes)

Screenshot `screens/05_native_histogram_run.png` (257668 bytes)


## 14.6 Building the k6 dashboard

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=dash-demo 06_dashboard_load.js
    checks_succeeded...: 95.64% 725 out of 758
    checks_failed......: 4.35%  33 out of 758

    ✓ pizza: 200
    ✓ quotes: 200
    ✗ planted error: 200
      ↳  0% — ✓ 0 / ✗ 33

    HTTP
    http_req_duration..............: avg=45.06ms min=88.7µs   med=555.23µs max=303.4ms p(90)=300.53ms p(95)=300.98ms
      { expected_response:true }...: avg=45.83ms min=178.05µs med=560.24µs max=303.4ms p(90)=300.56ms p(95)=300.99ms
    http_req_failed................: 1.67%  33 out of 1967
    http_reqs......................: 1967   24.383441/s

    EXECUTION
    iteration_duration.............: avg=790.4ms min=314.68ms med=1s       max=1.01s   p(90)=1s       p(95)=1s      
    iterations.....................: 725    8.987288/s
    vus............................: 2      min=0          max=9 
    vus_max........................: 14     min=14         max=14

    NETWORK
    data_received..................: 1.2 MB 15 kB/s
    data_sent......................: 194 kB 2.4 kB/s



```

```console
$ python3 06_check_queries.py dash-demo
1. Virtual users (time series)                                 1 series
2. Rate: requests per second by scenario (time series, stacked 2 series
3. Errors: failed requests in percent (time series, unit Perce 1 series
4. Errors: requests per second by status (time series, stacked 2 series
5. Duration: p95 of everything (time series, unit milliseconds 1 series
5. Duration: p95 of everything (time series, unit milliseconds empty
6. Duration: p95 by scenario (time series)                     2 series
7. Duration: p95 by request name (time series)                 6 series
8. One number for the whole run: p95 (stat, query type Instant 1 series
9. Failing checks per second (time series)                     1 series
10. Dropped iterations per second (time series)                empty
```

```console
$ python3 ../../../stack/observability/tools/check_dashboards.py --testid dash-demo | sed -n '/k6 test run/,/Load generator/p'
k6 test run: 33 queries with data, 1 empty
    empty: Iterations per second, and dropped [B]
Load generator health: 26 queries with data, 1 empty
```

Screenshot `screens/06_k6_test_run_dashboard.png` (405522 bytes)


## 14.7 Annotations: marking test start and end

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=annot-demo -e TESTID=annot-demo 07_annotations.js 2>&1 | grep -E "annotation|http_reqs|level="
time="2026-11-18T19:53:16Z" level=info msg="annotation 5 closed: HTTP 200" source=console
    http_reqs......................: 122   4.05577/s
```

```console
$ curl -s 'localhost:3000/api/annotations?tags=testid:annot-demo&limit=1' | cut -c1-320; echo
[{"id":5,"dashboardUID":"","created":1795031566020,"updated":1795031596092,"time":1795031566019,"timeEnd":1795031596086,"text":"k6 test annot-demo: 4 VUs for 30s against http://localhost:333

```

```console
$ source ../../../stack/observability/k6-otel.env && ./07_annotate.sh annot-shell k6 run --quiet -o opentelemetry 04_small_load.js 2>&1 | tail -2

{"id":6,"message":"Annotation added"}
```

Screenshot `screens/07_annotation_band_k6_dashboard.png` (156931 bytes)

Screenshot `screens/07_annotation_band_host_dashboard.png` (183434 bytes)


## 14.8 Tagging every run with a test id

```console
$ ./08_run_with_testid.sh 2>&1 | grep -v "^$" | grep -E "TESTID|testid=|http_req_duration\.|http_reqs|runs Prometheus|^   |Open|http://"
    checks_succeeded...: 100.00% 160 out of 160
    checks_failed......: 0.00%   0 out of 160
    ✓ status 200
    HTTP
    http_req_duration..............: avg=1.04ms   min=313.63µs med=960.3µs  max=2.31ms   p(90)=1.72ms   p(95)=1.86ms  
      { expected_response:true }...: avg=1.04ms   min=313.63µs med=960.3µs  max=2.31ms   p(90)=1.72ms   p(95)=1.86ms  
    http_req_failed................: 0.00% 0 out of 160
    http_reqs......................: 160   7.972389/s
    EXECUTION
    iteration_duration.............: avg=501.69ms min=500.49ms med=501.65ms max=503.17ms p(90)=502.45ms p(95)=502.74ms
    iterations.....................: 160   7.972389/s
    vus............................: 4     min=4        max=4
    vus_max........................: 4     min=4        max=4
    NETWORK
    data_received..................: 99 kB 4.9 kB/s
    data_sent......................: 19 kB 965 B/s
runs Prometheus knows that start with 'testid':
   testid-20261118-191351-nogit
   testid-20261118-191730-nogit
   testid-20261118-195338-nogit
Open this run:
http://localhost:3000/d/k6-test-run/k6-test-run?var-testid=testid-20261118-195338-nogit&from=1795031608000&to=1795031653000
```

```console
$ curl -s -G localhost:9090/api/v1/series --data-urlencode 'match[]=k6_vus{testid=""}' | cut -c1-260; echo
{"status":"success","data":[{"__name__":"k6_vus","build":"abc","env":"local","job":"k6","service_name":"k6","service_version":"2.4.0"}]}

```

Screenshot `screens/08_dashboard_filtered_by_testid.png` (76111 bytes)


## 14.9 Watching the load generator itself

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=loadgen-light -e WORK=0 09_loadgen_health.js 2>&1 | grep -E "dropped|script_time|http_reqs|iterations\.|http_req_duration\.|✓|✗|level="
    dropped_iterations
    ✓ 'count==0' count=0
    ✓ status 200
    script_time....................: avg=2.58µs   min=0s       med=0s      max=1ms    p(90)=0s       p(95)=0s      
    http_req_duration..............: avg=449.93µs min=209.03µs med=375.8µs max=5.45ms p(90)=652.68µs p(95)=819.53µs
    http_reqs......................: 12001  300.020069/s
    dropped_iterations.............: 0      0/s
    iterations.....................: 12001  300.020069/s
```

Heavy run (8 VUs on CPU for 40 s, run once on purpose: the lesson is about the generator being the bottleneck):

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=loadgen-heavy -e WORK=20000 09_loadgen_health.js 2>&1 | grep -E "dropped|script_time|http_reqs|iterations\.|http_req_duration\.|✓|✗|level="
time="2026-11-18T19:54:46Z" level=warning msg="Insufficient VUs, reached 8 active VUs and cannot initialize more" executor=constant-arrival-rate scenario=steady
    dropped_iterations
    ✗ 'count==0' count=5930
    ✓ status 200
    script_time....................: avg=49.42ms  min=40ms     med=49ms     max=72ms    p(90)=54ms     p(95)=56ms   
    http_req_duration..............: avg=575.51µs min=332.68µs med=494.44µs max=13.72ms p(90)=798.52µs p(95)=1.01ms 
    http_reqs......................: 6071   151.656119/s
    dropped_iterations.............: 5930   148.13388/s
    iterations.....................: 6071   151.656119/s
time="2026-11-18T19:55:26Z" level=error msg="thresholds on metrics 'dropped_iterations' have been crossed"
```

```console
$ curl -s -G localhost:9090/api/v1/query --data-urlencode 'query=max_over_time(sum(rate(namedprocess_namegroup_cpu_seconds_total{groupname="k6"}[30s]))[3m:10s])' | python3 -c "import json,sys; print('peak k6 CPU cores in the last 3 min:', json.load(sys.stdin)['data']['result'][0]['value'][1])"
peak k6 CPU cores in the last 3 min: 8.489500000000005
```

Screenshot `screens/09_load_generator_health.png` (354574 bytes)


## All dashboards: every query

```console
$ python3 ../../../stack/observability/tools/check_dashboards.py --testid dash-demo --range 30m
testid=dash-demo range=30m prometheus=http://localhost:9090

Database (Postgres): 26 queries with data, 0 empty
Host and containers: 23 queries with data, 0 empty
k6 test run: 33 queries with data, 1 empty
    empty: Iterations per second, and dropped [B]
Load generator health: 26 queries with data, 1 empty
    empty: Dropped iterations per second [A]
Redis: 19 queries with data, 1 empty
    empty: Memory [C]
SlowShop service: 40 queries with data, 0 empty
```

