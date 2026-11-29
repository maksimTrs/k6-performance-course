# Section 15 run log

Produced by `verify.sh` on the build box on 2026-11-18 19:55 UTC. Every block is a real command and
the real tail of its output. k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64). Target: `http://localhost:18081` (Micrometer instance label `a7-slowshop`).

The build box is shared. The instrumented SlowShop used here is a second copy of agent 1's image started with
`final/02_otel_agent.env` on port 18081 (same Postgres and Redis, its own supplier stub), because the copy on
8081 is restarted and has faults flipped by other agents. Panels fed by OpenTelemetry metrics
(`service_name="slowshop"`) therefore also contain the other copy's traffic; Micrometer panels are filtered
to this copy with the dashboard's Instance variable.

## 15.2 Instrumenting SlowShop with the OpenTelemetry Java agent (no code)

```console
$ docker compose -p slowshop -f ../../../apps/slowshop/docker-compose.yml -f 02_slowshop.override.yaml config 2>/dev/null | grep -E 'COPY_FROM_BAGGAGE|OTEL_JAVAAGENT_EXTENSIONS|OTEL_ENABLED|CAPTURE_REQUEST_HEADERS|pyroscope-otel' | sort -u | head -8
        source: /home/ubuntu/k6c/a7/sections/15-server-observability/final/agents/pyroscope-otel-javaagent-extension.jar
        target: /opt/agents/pyroscope-otel-javaagent-extension.jar
      OTEL_ENABLED: "true"
      OTEL_INSTRUMENTATION_HTTP_SERVER_CAPTURE_REQUEST_HEADERS: X-Test-Id
      OTEL_JAVAAGENT_EXTENSIONS: /opt/agents/pyroscope-otel-javaagent-extension.jar
      OTEL_JAVA_EXPERIMENTAL_LOG_ATTRIBUTES_COPY_FROM_BAGGAGE_INCLUDE: '*'
      OTEL_JAVA_EXPERIMENTAL_SPAN_ATTRIBUTES_COPY_FROM_BAGGAGE_INCLUDE: '*'
  OTEL_ENABLED: "true"
```

```console
$ ./02_instrument_slowshop.sh verify
request: HTTP 200 in 0.016027s
trace id 1dccf1648593aad59c4c99a19d36ffb3   testid agent-check-195552   (waiting 15 s for the data to be shipped)

== 1. TRACE in Tempo
  slowshop  slowshop                                         0.12 ms  testid=agent-check-195552
  slowshop  SELECT slowshop                                  0.15 ms  testid=agent-check-195552
  slowshop  SELECT slowshop.products                         0.27 ms  testid=agent-check-195552
  slowshop  GET                                             13.60 ms  testid=agent-check-195552
  slowshop  GET /api/products/{id}/recommendations          15.51 ms  testid=agent-check-195552
  supplier  GET /supplier/recommendations/                  12.23 ms  testid=agent-check-195552

== 2. METRICS in Prometheus (from the agent, job k6-course/slowshop)
   /api/products = 42426 requests
   /api/products/{id}/recommendations = 11527 requests
   /api/products/{id} = 18034 requests
   JVM series: 234

== 3. LOGS in Loki, filtered by the test id
   FAULT cache_stampede -> ON | level=warn trace_id=b10dd8959caeaa5becb7c6d44403dfa5 testid=agent-check-195552
   FAULT cache_stampede -> OFF | level=warn trace_id=2f33d9238f677da760fec759633f45f9 testid=agent-check-195552

== 4. PROFILES in Pyroscope
   services: None
   block:contentions:count:block:count
   block:contentions:count:contentions:count
   block:delay:nanoseconds:block:count
   block:delay:nanoseconds:contentions:count
   goroutines:goroutine:count:goroutine:count
   memory:alloc_in_new_tlab_bytes:bytes:space:bytes
   memory:alloc_in_new_tlab_objects:count:space:bytes
   memory:alloc_objects:count:space:bytes
   memory:alloc_space:bytes:space:bytes
   memory:inuse_objects:count:space:bytes
   memory:inuse_space:bytes:space:bytes
   mutex:contentions:count:contentions:count
   mutex:contentions:count:mutex:count
   mutex:delay:nanoseconds:contentions:count
   mutex:delay:nanoseconds:mutex:count
   process_cpu:cpu:nanoseconds:cpu:nanoseconds
   process_cpu:samples:count:cpu:nanoseconds
```

Screenshot `screens/02_trace_from_one_curl.png` (143320 bytes)


## 15.3 Server dashboards: JVM, pool, database, Redis

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=server-dash-1 03_server_dashboards.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ 'p(95)<400' p(95)=52.23ms
    ✓ 'p(95)<600' p(95)=5.39ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    ✓ login: 200
    ✓ cart: 201
    ✓ order: 201
    ✓ products: 200
    ✓ product: 200
    ✓ recommendations: 200
    http_req_duration..............: avg=7.24ms   min=447.31µs med=2.48ms   max=58.49ms p(90)=14.96ms p(95)=49.48ms
      { expected_response:true }...: avg=7.24ms   min=447.31µs med=2.48ms   max=58.49ms p(90)=14.96ms p(95)=49.48ms
      { scenario:browse }..........: avg=8.85ms   min=447.31µs med=2.08ms   max=58.49ms p(90)=17.01ms p(95)=52.23ms
      { scenario:buy }.............: avg=3.61ms   min=903.12µs med=3.5ms    max=6.44ms  p(90)=5.28ms  p(95)=5.39ms 
    http_req_failed................: 0.00%  0 out of 4287
    http_reqs......................: 4287   38.689377/s
    iteration_duration.............: avg=718.53ms min=9.73ms   med=807.63ms max=1.55s   p(90)=1.38s   p(95)=1.44s  
```

Screenshot `screens/03_slowshop_service.png` (519509 bytes)

Screenshot `screens/03_database_postgres.png` (374536 bytes)

Screenshot `screens/03_redis.png` (169315 bytes)

Screenshot `screens/03_host_containers.png` (308816 bytes)

Screenshot `screens/03_k6_side.png` (344390 bytes)


## 15.4 Logs in Loki, filtered to one test run

Run once at 36 VUs on purpose: the lesson needs the 3-connection pool to be exhausted.

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=logs-demo-195822 --log-output=loki=http://localhost:3100/loki/api/v1/push,label.app=k6,label.testid=logs-demo-195822 04_logs_one_run.js 2>&1 | grep -E 'http_req_failed|http_reqs|✓|✗|↳' | cut -c1-150
    ✓ login: 200
    ✗ report: 200
      ↳  99% — ✓ 270 / ✗ 1
    ✗ cart: 201
      ↳  99% — ✓ 101 / ✗ 1
    ✗ order: 201
      ↳  97% — ✓ 99 / ✗ 3
    http_req_failed................: 0.86%  5 out of 579
    http_reqs......................: 579    18.223163/s
```

```console
$ ./04_check_logs.sh logs-demo-195822
== 1. server lines of this run
   {service_name="slowshop"} | testid="logs-demo-195822"
   -> 8 lines
      FAULT small_pool -> ON | detected_level=warn scenario=setup trace_id=c9bd12648a104eca6cbdfa80e4b57899
      Connection pool size is now 3 | detected_level=warn scenario=setup trace_id=c9bd12648a104eca6cbdfa80e4b57899
      Database connection not available: Could not open JDBC Connection for transaction | detected_level=error scenario=buy trace_id=4bfdc999c315256151ff51bd81471bcd
== 2. server errors of this run
   {service_name="slowshop"} | testid="logs-demo-195822" | detected_level="error"
   -> 4 lines
      Database connection not available: Could not open JDBC Connection for transaction | detected_level=error scenario=buy trace_id=4bfdc999c315256151ff51bd81471bcd
      Database connection not available: Failed to obtain JDBC Connection | detected_level=error scenario=report trace_id=422f8c4ac2bf0805f6b4820bd15d675c
      Database connection not available: Failed to obtain JDBC Connection | detected_level=error scenario=buy trace_id=bb621ff2fa17d783077ba644e90a2b39
== 3. server errors per scenario
      {'scenario': 'buy'} 3
      {'scenario': 'report'} 1
== 4. k6's own lines
   {app="k6", testid="logs-demo-195822"}
   -> 5 lines
      run logs-demo-195822: fault small_pool ON for this test | detected_level=info
      request failed step=order status=503 trace_id=4bfdc999c315256151ff51bd81471bcd testid=logs-demo-195822 | detected_level=error
      request failed step=cart status=503 trace_id=bb621ff2fa17d783077ba644e90a2b39 testid=logs-demo-195822 | detected_level=error
== 5. failed requests reported by k6
   {app="k6", testid="logs-demo-195822"} |= "request failed"
   -> 3 lines
      request failed step=order status=503 trace_id=4bfdc999c315256151ff51bd81471bcd testid=logs-demo-195822 | detected_level=error
      request failed step=cart status=503 trace_id=bb621ff2fa17d783077ba644e90a2b39 testid=logs-demo-195822 | detected_level=error
      request failed step=order status=503 trace_id=6014af7aa1589879501fe65cca1877e8 testid=logs-demo-195822 | detected_level=error
== 6. the server's line for the same request (trace 6014af7aa1589879501fe65cca1877e8)
   {service_name="slowshop"} | trace_id="6014af7aa1589879501fe65cca1877e8"
   -> 1 lines
      Database connection not available: Could not open JDBC Connection for transaction | detected_level=error scenario=buy trace_id=6014af7aa1589879501fe65cca1877e8
```

Screenshot `screens/04_loki_server_errors_of_one_run.png` (203179 bytes)

Screenshot `screens/04_loki_k6_own_logs.png` (164880 bytes)


## 15.5 Trace context from k6: finding the slow request's trace in Tempo

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=trace-demo-1 05_trace_context.js 2>&1 | grep -E 'SLOW|slow_requests|http_req_duration\.' | tail -8 | cut -c1-190
time="2026-11-18T19:59:26Z" level=info msg="SLOW GET /api/products/{id}/recommendations 57ms status=200 trace_id=37ea66e66345bebde407b7e88b2c4ed1" source=console
time="2026-11-18T19:59:32Z" level=info msg="SLOW GET /api/products/{id}/recommendations 57ms status=200 trace_id=80235bd3eb391f2293dcab1e34c812d7" source=console
time="2026-11-18T19:59:33Z" level=info msg="SLOW GET /api/products/{id}/recommendations 56ms status=200 trace_id=51f85b0c97c86643862adbbef8eadea6" source=console
time="2026-11-18T19:59:33Z" level=info msg="SLOW GET /api/products/{id}/recommendations 58ms status=200 trace_id=e199f93de2ffb24f252e2c90c9b07de0" source=console
time="2026-11-18T19:59:37Z" level=info msg="SLOW GET /api/products/{id}/recommendations 58ms status=200 trace_id=7ecfb3cedee2461de856e745b9d4a51a" source=console
time="2026-11-18T19:59:42Z" level=info msg="SLOW GET /api/products/{id}/recommendations 58ms status=200 trace_id=0b7837b651b5b40ec286cdeb86ca605c" source=console
    slow_requests..................: 54     1.333074/s
    http_req_duration..............: avg=10.27ms min=487.96µs med=2.11ms   max=58.3ms   p(90)=49.78ms  p(95)=53.6ms  
```

```console
$ ./05_find_traces.sh trace-demo-1 0b7837b651b5b40ec286cdeb86ca605c
== 1. one exact request: 0b7837b651b5b40ec286cdeb86ca605c
      +    0.00 ms  slowshop  GET /api/products/{id}/recommendations                 57.56 ms
      +    0.09 ms  slowshop  SELECT slowshop                                         0.38 ms
      +    0.52 ms  slowshop  GET                                                    15.72 ms
      +    0.85 ms  supplier  GET /supplier/recommendations/                         15.27 ms
      +   56.96 ms  slowshop  SELECT slowshop.products                                0.46 ms
== 2. every trace of this run
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" }
   -> 20 traces (limit 20)
      01565c740674e18eb5114df5a6b95b2f     16 ms  <root span not yet received> ?
      003a09d5117708f6fec39af5fcb05960     15 ms  <root span not yet received> ?
      035ee6d93a88344f8da28b086b8181cf     14 ms  <root span not yet received> ?
== 3. only the slow ones
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" && kind = server && duration > 100ms }
   -> 0 traces (limit 20)
== 4. slow requests of one endpoint
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 50ms }
   -> 20 traces (limit 20)
      5069cd4819ebf447f87a44dd65ecd634     56 ms  <root span not yet received> ?
      0aaa28791769f93ecd6edb6349665c55     55 ms  <root span not yet received> ?
      1a1d12607fecd455b379119d13b63623     55 ms  <root span not yet received> ?
== 5. failed on the server
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.response.status_code >= 500 }
   -> 0 traces (limit 20)
== 6. time lost in the supplier
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" } && { resource.service.name = "supplier" && duration > 5ms }
   -> 20 traces (limit 20)
      0aaa28791769f93ecd6edb6349665c55     55 ms  <root span not yet received> ?
      05c46e93ef58d72b16a3a1c76e13e333     52 ms  <root span not yet received> ?
      0cd42a1ddb0f1f4ce1db58f757b4c867     51 ms  <root span not yet received> ?
== 7. a slow SQL statement
   { span.testid = "trace-demo-1" && span.db.system.name = "postgresql" && duration > 20ms }
   -> 0 traces (limit 20)
```

Screenshot `screens/05_tempo_traceql_one_run.png` (250690 bytes)

Screenshot `screens/05_tempo_trace_logged_by_k6.png` (146551 bytes)


## 15.6 k6 native tracing: spans per scenario and iteration

```console
$ k6 features
FEATURE                LIFECYCLE      DESCRIPTION
async-metric-context   Experimental   Propagate metric context through asynchronous operations
freeze-env             Experimental   Freeze __ENV object to prevent modifications from JS code
merge-run-tags         Experimental   Merge run tags across config layers instead of replacing
native-histograms      Experimental   Use native histograms for trend metrics
native-tracing         Experimental   Trace the test run, scenarios, VUs and iterations as spans
```

```console
$ k6 run --quiet --features native-tracing --traces-output=otel --tag testid=native-trace-1 06_native_tracing.js 2>&1 | grep -E 'level=|iterations\.\.|✓|✗' | cut -c1-190
time="2026-11-18T19:59:59Z" level=info msg="Experimental feature enabled" feature=native-tracing lifecycle=experimental
time="2026-11-18T20:00:01Z" level=error msg="Error: planted failure: iteration 3 of the search scenario\n\tat search (file:///home/ubuntu/k6c/a7/sections/15-server-observability/final/06_nat
    ✓ product 200
    ✓ search 200
    iterations.....................: 14     5.792806/s
```

```console
$ k6 run --quiet --features native-tracing --traces-output=otel=http://localhost:4318,proto=http 06_native_tracing.js 2>&1 | grep -E 'feature|iterations\.\.' | cut -c1-190
time="2026-11-18T20:00:01Z" level=info msg="Experimental feature enabled" feature=native-tracing lifecycle=experimental
    iterations.....................: 14     5.79049/s
```

```console
$ curl -s -G localhost:3200/api/search --data-urlencode 'q={ resource.service.name = "k6" }' --data-urlencode limit=3 | python3 -c "
import json,sys,urllib.request
t = json.load(sys.stdin)['traces'][0]
print('trace', t['traceID'].zfill(32), t.get('rootServiceName'), t.get('rootTraceName'), t.get('durationMs'), 'ms')
tr = json.load(urllib.request.urlopen('http://localhost:3200/api/traces/' + t['traceID']))
rows = []
for b in tr['batches']:
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            at = {a['key']: list(a['value'].values())[0] for a in s.get('attributes', [])}
            rows.append((int(s['startTimeUnixNano']), s['name'], at.get('test.scenario', ''), at.get('test.vu', ''), at.get('test.iteration.number', ''), s.get('status', {}).get('code', '')))
for _, name, sc, vu, it, st in sorted(rows): print(f'  {name:10} scenario={sc:7} vu={vu:2} iteration={it:2} {st}')
print(len(rows), 'spans in ONE trace')"
Traceback (most recent call last):
  File "<string>", line 3, in <module>
IndexError: list index out of range
```

Screenshot `screens/06_tempo_k6_native_trace.png` (69811 bytes)


## 15.7 From p99 spike to trace to slow span

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=spike-demo-1 07_p99_to_span.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✗ 'p(99)<500' p(99)=2.66s
    ✓ products: 200
    ✓ product: 200
    ✓ login: 200
    ✓ cart: 201
    ✓ order: 201
    ✓ recommendations: 200
    http_req_duration..............: avg=67.29ms  min=374.72µs med=2.37ms   max=3s     p(90)=50.5ms   p(95)=55.35ms
      { expected_response:true }...: avg=67.29ms  min=374.72µs med=2.37ms   max=3s     p(90)=50.5ms   p(95)=55.35ms
      { scenario:browse }..........: avg=81.58ms  min=374.72µs med=2.13ms   max=3s     p(90)=52.29ms  p(95)=56.2ms 
    http_req_failed................: 0.00%  0 out of 4442
    http_reqs......................: 4442   49.04736/s
    iteration_duration.............: avg=633.22ms min=10ms     med=521.46ms max=30.13s p(90)=563.35ms p(95)=2.77s  
time="2026-11-18T20:01:46Z" level=error msg="thresholds on metrics 'http_req_duration{scenario:browse}' have been crossed"
```

```console
$ ./07_follow_the_spike.sh spike-demo-1
== 1. client side: worst p99 and p50 over the run (ms)
         2957.3 ms p99  (all)
            3.3 ms p50  (all)
== 2. which request: worst p95 by name (ms)
         2966.1 ms  name=GET /api/products/{id}/recommendations
           42.1 ms  name=PUT /admin/faults/{name}
           21.8 ms  name=grafana annotation
            6.1 ms  name=POST /api/auth/login
== 3. server side: worst p95 by route (s -> shown as ms)
         4866.4 ms  http_route=/api/cart/items
         4775.0 ms  http_route=/api/products/{id}/recommendations
         3149.1 ms  http_route=/api/orders
         2451.5 ms  http_route=/api/reports/top-products
== 4. USE: what was the outgoing call doing (worst p95, ms)
         4768.4 ms  server_address=a7-supplier
== 5. exemplars on the server histogram for that route (trace ids of real slow requests)
     102 exemplars; slowest:
         2999.7 ms  trace_id=20037da0cc1c6989a9e79fb9465a8798
         2850.3 ms  trace_id=b3f4f71d35c9b32d88065cbe2e94b3b2
         2824.4 ms  trace_id=2b5e07a36e2ad69e76cda4fee2c07b83
== 5b. the same by TraceQL
     { resource.service.name = "slowshop" && span.testid = "spike-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 1s }
     slowest trace: 20037da0cc1c6989a9e79fb9465a8798
== 6. the trace, span by span
     +     0.0 ms  slowshop  GET /api/products/{id}/recommendations      2999.7 ms  ##############################
     +     0.1 ms  slowshop  SELECT slowshop                                0.1 ms  #
     +     0.3 ms  slowshop  GET                                         2998.7 ms  #############################
     +     0.5 ms  supplier  GET /supplier/recommendations/              2998.4 ms  #############################
     +  2999.0 ms  slowshop  SELECT slowshop.products                       0.5 ms  #
== 7. the server's warnings and errors of this run
     19:34:40 FAULT slow_supplier -> ON
     19:35:10 FAULT slow_supplier -> OFF
     20:00:46 FAULT slow_supplier -> ON
     20:01:16 FAULT slow_supplier -> OFF
```

Screenshot `screens/07_step1_k6_p99_spike.png` (351413 bytes)

Screenshot `screens/07_step3_slowshop_service.png` (552076 bytes)

Screenshot `screens/07_step6_slow_trace.png` (141531 bytes)

Screenshot `screens/07_step7_logs.png` (130530 bytes)


## 15.8 Profiles in Pyroscope: the flame graph of a load test

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=profile-demo-1 08_flamegraph_load.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ cart: 201
    ✓ order: 201
    ✓ recommendations: 200
    http_req_duration..............: avg=14.62ms  min=311.57µs med=2.14ms max=384.78ms p(90)=51.39ms  p(95)=56.12ms 
      { expected_response:true }...: avg=14.62ms  min=311.57µs med=2.14ms max=384.78ms p(90)=51.39ms  p(95)=56.12ms 
    http_req_failed................: 0.00% 0 out of 33494
    http_reqs......................: 33494 371.174864/s
    iteration_duration.............: avg=100.81ms min=58.65ms  med=69.2ms max=44s      p(90)=117.19ms p(95)=254.87ms
```

```console
$ python3 08_top_functions.py slowshop 3m cpu
cpu profile of {service_name="slowshop"}, last 3m: total 44.91 s

Top 12 by SELF time (where it burns)
   56.0%     25.14 s  org/springframework/security/crypto/bcrypt/BCrypt.encipher
    8.3%      3.74 s  ./usr/lib/x86_64-linux-gnu/libc.so.6
    1.0%      0.45 s  .itable stub
    0.8%      0.34 s  org/springframework/security/crypto/bcrypt/BCrypt.key
    0.6%      0.29 s  java/util/HashMap.getNode
    0.6%      0.29 s  org/springframework/security/crypto/bcrypt/BCrypt.streamtowords
    0.4%      0.17 s  org/apache/tomcat/util/threads/ThreadPoolExecutor.runWorker
    0.4%      0.16 s  libc.so.6.epoll_ctl
    0.3%      0.14 s  .[vdso]
    0.3%      0.14 s  java/util/concurrent/ConcurrentHashMap.get
    0.3%      0.13 s  java/lang/String.length
    0.3%      0.13 s  io/opentelemetry/javaagent/shaded/io/opentelemetry/context/ArrayBasedContext.get

Top 12 of our own code (com.slowshop) by TOTAL time (who is responsible)
   78.8%     35.39 s  com/slowshop/web/RateLimitFilter.doFilterInternal
   78.7%     35.33 s  com/slowshop/web/LeakFilter.doFilterInternal
   58.1%     26.11 s  com/slowshop/user/UserController.login
    3.3%      1.46 s  com/slowshop/order/OrderController.checkout
    3.3%      1.46 s  com/slowshop/order/OrderService.checkout
    3.1%      1.39 s  com/slowshop/product/ProductController.recommendations
    2.1%      0.94 s  com/slowshop/order/OrderService$$Lambda_.doInTransaction
    2.1%      0.94 s  com/slowshop/order/OrderService.lambda$checkout$0
    2.0%      0.88 s  com/slowshop/product/ProductController.list
    1.9%      0.87 s  com/slowshop/supplier/SupplierClient.recommendedIds
    1.6%      0.71 s  com/slowshop/product/ProductController.get
    1.4%      0.64 s  com/slowshop/product/ProductRepository$$SpringCGLIB$$0.findByIds
```

```console
$ python3 08_top_functions.py slowshop 3m lock
lock profile of {service_name="slowshop"}, last 3m: total 153.24 s

Top 12 by SELF time (where it burns)
  100.0%    153.24 s  com/slowshop/order/StockService.reserve
    0.0%      0.00 s  okhttp3/internal/http2/Http2Writer.ping
    0.0%      0.00 s  java/lang/Thread.run
    0.0%      0.00 s  java/lang/Thread.runWith
    0.0%      0.00 s  java/util/concurrent/ThreadPoolExecutor$Worker.run
    0.0%      0.00 s  org/apache/tomcat/util/threads/TaskThread$WrappingRunnable.run
    0.0%      0.00 s  java/util/concurrent/ThreadPoolExecutor.runWorker
    0.0%      0.00 s  org/apache/tomcat/util/threads/ThreadPoolExecutor$Worker.run
    0.0%      0.00 s  okhttp3/internal/concurrent/TaskRunner$runnable$1.run
    0.0%      0.00 s  org/apache/tomcat/util/threads/ThreadPoolExecutor.runWorker
    0.0%      0.00 s  okhttp3/internal/concurrent/TaskQueue$execute$1.runOnce
    0.0%      0.00 s  org/apache/tomcat/util/net/SocketProcessorBase.run

Top 12 of our own code (com.slowshop) by TOTAL time (who is responsible)
  100.0%    153.24 s  com/slowshop/web/RateLimitFilter.doFilterInternal
  100.0%    153.24 s  com/slowshop/web/LeakFilter.doFilterInternal
  100.0%    153.24 s  com/slowshop/order/OrderController.checkout
  100.0%    153.24 s  com/slowshop/order/OrderService.checkout
  100.0%    153.24 s  com/slowshop/order/OrderService$$Lambda_.doInTransaction
  100.0%    153.24 s  com/slowshop/order/OrderService.lambda$checkout$0
  100.0%    153.24 s  com/slowshop/order/StockService.reserve
```

Screenshot `screens/08_pyroscope_cpu_flamegraph.png` (393935 bytes)

Screenshot `screens/08_pyroscope_lock_flamegraph.png` (257383 bytes)


## 15.9 Baggage: labelling profiles by scenario

```console
$ docker compose -p qp-profiled -f 09_quickpizza_profiled.compose.yaml up -d 2>&1 | tail -1; sleep 5; curl -s -o /dev/null -w "QuickPizza on 3353: HTTP %{http_code}\n" localhost:3353/api/quotes
 Container qp-profiled-quickpizza-1 Running 
QuickPizza on 3353: HTTP 200
```

```console
$ source ../../../stack/observability/k6-otel.env && BASE_URL=http://localhost:3353 k6 run --quiet -o opentelemetry --tag testid=baggage-demo-1 09_baggage_profiles.js 2>&1 | grep -E 'http_reqs|✓|✗' | cut -c1-150
    ✓ quotes 200
    ✓ names 200
    ✓ pizza 200
    http_reqs......................: 20349  338.273756/s
```

```console
$ python3 09_profile_by_label.py quickpizza k6_scenario 3m
labels on quickpizza profiles: k6_name, k6_scenario, k6_test_run_id, namespace, pyroscope_spy, service_git_ref, service_name, service_repository

CPU seconds of quickpizza in the last 3m, by k6_scenario
     50.66 s   72.5%  order
     16.27 s   23.3%  (no label: not from k6)
      2.97 s    4.2%  browse
```

```console
$ python3 09_profile_by_label.py quickpizza k6_name 3m | tail -6

CPU seconds of quickpizza in the last 3m, by k6_name
     50.66 s   72.5%  POST /api/pizza
     16.27 s   23.3%  (no label: not from k6)
      1.53 s    2.2%  GET /api/quotes
      1.44 s    2.1%  GET /api/names
```

```console
$ python3 09_profile_by_label.py slowshop span_name 10m | tail -7
labels on slowshop profiles: jfr_event, pyroscope_spy, service_name, span_name

CPU seconds of slowshop in the last 10m, by span_name
     46.12 s   50.6%  (no label: not from k6)
     35.51 s   39.0%  POST
      9.52 s   10.4%  GET
      0.01 s    0.0%  PUT
```

Screenshot `screens/09_pyroscope_by_scenario.png` (329666 bytes)

Screenshot `screens/09_pyroscope_order_scenario_only.png` (323737 bytes)


## 15.10 Database view: slow query log, EXPLAIN, pg_stat_statements

```console
$ ./10_database_view.sh
NOTICE:  extension "pg_stat_statements" already exists, skipping
 reset 
-------
 t
(1 row)

== slow query log: on, threshold 20 ms
 pg_reload_conf 
----------------
 t
(1 row)

 log_min_duration_statement 
----------------------------
 20ms
(1 row)

== load with the fault ON (testid db-demo-200534)
    ✓ login 200
    ✓ orders 200
    http_req_duration..............: avg=155.86ms min=4.25ms   med=34.93ms  max=828.55ms p(90)=443.86ms p(95)=512.29ms
    http_reqs......................: 1183   38.62677/s

== pg_stat_statements: top 5 by total time
 calls | total_ms | mean_ms | rows  |                                           query                                            
-------+----------+---------+-------+--------------------------------------------------------------------------------------------
  2539 |   591997 |  233.16 | 11212 | SELECT id, status, total, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC LIMIT
  2583 |   115137 |   44.57 |  2583 | SELECT count(*) FROM orders WHERE user_id = $1
     1 |       79 |   78.65 |     0 | EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF) SELECT id,status,total,created_at FROM orders WHE
     1 |       78 |   78.16 |     7 | EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF) SELECT id,status,total,created_at FROM orders WHE
  1577 |       55 |    0.03 |  2678 | SELECT oi.product_id, p.name, oi.qty, oi.price FROM order_items oi JOIN products p ON p.id
(5 rows)

== slow query log lines in Loki: {container="slowshop-postgres-1"} |= "duration:" |= "FROM orders WHERE user_id"
   1000 lines in the last 2 minutes; two of them:
    2026-11-18 20:06:08.637 UTC [8054] LOG:  duration: 168.638 ms  execute S_15: SELECT id, status, total, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC LIMIT $2
    2026-11-18 20:06:08.619 UTC [8051] LOG:  duration: 144.088 ms  execute S_15: SELECT id, status, total, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC LIMIT $2

== is the index there right now?
 idx_orders_user_id_exists 
---------------------------
                         0
(1 row)

== EXPLAIN without the index
NOTICE:  index "idx_orders_user_id" does not exist, skipping
                                                    QUERY PLAN                                                     
-------------------------------------------------------------------------------------------------------------------
 Limit  (cost=15588.13..15588.15 rows=9 width=27) (actual time=28.238..28.240 rows=3 loops=1)
   Buffers: shared hit=11273
   ->  Sort  (cost=15588.13..15588.15 rows=9 width=27) (actual time=28.237..28.238 rows=3 loops=1)
         Sort Key: id DESC
         Sort Method: quicksort  Memory: 25kB
         Buffers: shared hit=11273
         ->  Seq Scan on orders  (cost=0.00..15587.99 rows=9 width=27) (actual time=18.949..28.212 rows=3 loops=1)
               Filter: (user_id = 4242)
               Rows Removed by Filter: 353903
               Buffers: shared hit=11270
 Planning:
   Buffers: shared hit=79
 Planning Time: 0.321 ms
 Execution Time: 28.278 ms
(14 rows)

== switch the fault off (CREATE INDEX), EXPLAIN again
NOTICE:  relation "idx_orders_user_id" already exists, skipping
                                                               QUERY PLAN                                                                
-----------------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=25.65..25.68 rows=9 width=27) (actual time=0.056..0.057 rows=3 loops=1)
   Buffers: shared hit=11 read=1
   ->  Sort  (cost=25.65..25.68 rows=9 width=27) (actual time=0.055..0.056 rows=3 loops=1)
         Sort Key: id DESC
         Sort Method: quicksort  Memory: 25kB
         Buffers: shared hit=11 read=1
         ->  Index Scan using idx_orders_user_id on orders  (cost=0.42..25.51 rows=9 width=27) (actual time=0.031..0.039 rows=3 loops=1)
               Index Cond: (user_id = 4242)
               Buffers: shared hit=8 read=1
 Planning:
   Buffers: shared hit=91
 Planning Time: 0.253 ms
 Execution Time: 0.085 ms
(13 rows)

== slow query log: off
 pg_reload_conf 
----------------
 t
(1 row)

 log_min_duration_statement 
----------------------------
 -1
(1 row)

Grafana: dashboard 'Database (Postgres)', panels 'Rows read by sequential scans' and 'Top statements by time'.
```

Screenshot `screens/10_database_dashboard.png` (394955 bytes)

Screenshot `screens/10_slow_query_log_in_loki.png` (314615 bytes)


## 15.11 Exemplars: clicking from a graph to a trace

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=exemplar-demo-1 11_exemplars.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ recommendations: 200
    http_req_duration..............: avg=45.83ms  min=450.71µs med=2.08ms   max=2.95s  p(90)=51.26ms  p(95)=55.26ms 
      { expected_response:true }...: avg=45.83ms  min=450.71µs med=2.08ms   max=2.95s  p(90)=51.26ms  p(95)=55.26ms 
    http_req_failed................: 0.00%  0 out of 3279
    http_reqs......................: 3279   54.391011/s
    iteration_duration.............: avg=453.88ms min=310.39ms med=322.75ms max=15.04s p(90)=362.44ms p(95)=364.67ms
```

```console
$ ./11_show_exemplars.sh
== exemplars on http_server_request_duration_seconds_bucket, route /api/products/{id}/recommendations, last 10 minutes
   140 exemplars. Slowest five:
   20:01:09    2999.7 ms  bucket le=5      trace_id=20037da0cc1c6989a9e79fb9465a8798 span_id=1a0eedda615f1b7a
   20:06:58    2865.2 ms  bucket le=5      trace_id=cb9d01cee7f18db510f3aa78e4e5feab span_id=d813b4c1c0df4446
   20:06:47    2857.3 ms  bucket le=5      trace_id=096c51667f71afc5e4d7e2ba64e2cacd span_id=6a84478b1efc20e9
   20:00:49    2850.3 ms  bucket le=5      trace_id=b3f4f71d35c9b32d88065cbe2e94b3b2 span_id=e3204a2a018cbfae
   20:01:18    2824.4 ms  bucket le=5      trace_id=2b5e07a36e2ad69e76cda4fee2c07b83 span_id=2cbd03a6cfc65303

== the slowest one, opened in Tempo: 20037da0cc1c6989a9e79fb9465a8798
   slowshop  GET /api/products/{id}/recommendations          2999.7 ms   testid=spike-demo-1
   slowshop  SELECT slowshop                                    0.1 ms   testid=spike-demo-1
   slowshop  GET                                             2998.7 ms   testid=spike-demo-1
   supplier  GET /supplier/recommendations/                  2998.4 ms   testid=spike-demo-1
   slowshop  SELECT slowshop.products                           0.5 ms   testid=spike-demo-1

Grafana link: http://localhost:3000/explore?left=%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22query%22:%2220037da0cc1c6989a9e79fb9465a8798%22,%22queryType%22:%22traceql%22%7D%5D%7D
```

Screenshot `screens/11_exemplar_dots_on_duration_panel.png` (93292 bytes)

Screenshot `screens/11_trace_behind_the_exemplar.png` (141176 bytes)


## Assignment: prove where the time goes (solution run)

```console
$ cd ../assignments && source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=mystery-1 mystery_load.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ cart: 201
    ✓ order: 201
    ✓ recommendations: 200
    http_req_duration..............: avg=20.61ms  min=404.38µs med=2.5ms    max=149.57ms p(90)=100.67ms p(95)=100.9ms 
      { expected_response:true }...: avg=20.61ms  min=404.38µs med=2.5ms    max=149.57ms p(90)=100.67ms p(95)=100.9ms 
    http_req_failed................: 0.00%  0 out of 5532
    http_reqs......................: 5532   61.084937/s
    iteration_duration.............: avg=513.09ms min=9.45ms   med=553.91ms max=40s      p(90)=656.31ms p(95)=662.26ms
```

```console
$ cd ../assignments && ACT_INSTANCE=a7-slowshop ./solution/evidence.sh mystery-1
== 1. SYMPTOM, client side: p95 by request name, worst 30 s and best 30 s of the run (ms)
   worst:
       135.66  name=GET /api/products/{id}
        56.69  name=GET /api/products/{id}/recommendations
         8.19  name=POST /api/auth/login
         4.96  name=PUT /admin/faults/{name}
         3.90  name=GET /api/products
         3.76  name=POST /api/orders
   best:
        55.00  name=GET /api/products/{id}/recommendations
         4.96  name=PUT /admin/faults/{name}
         4.84  name=POST /api/auth/login
         2.73  name=POST /api/orders
         1.92  name=GET /api/products
         1.39  name=POST /api/cart/items
== 2. AGREEMENT, server side: average duration by route, worst 30 s (ms)
      3454.96  http_route=/api/products/{id}
      1147.60  http_route=/api/orders
      1083.03  http_route=/api/orders/{id}
       604.97  http_route=/api/products/{id}/recommendations
         6.49  http_route=/api/auth/login
== 3. RESOURCES (USE), peak during the run
   JVM process CPU (0..1):
         0.07  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop
   heap used / max:
         0.70  
   GC pause seconds per second:
         0.00  
   DB pool: active / max, pending:
         0.35  
         0.00  
   Tomcat busy threads (max 200):
         8.00  
   app executor: active, queued:
         0.00  
         0.00  
   JVM threads by state (peak):
        59.00  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop state=timed-waiting
        18.00  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop state=runnable
        15.00  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop state=waiting
         3.00  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop state=blocked
         0.00  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop state=new
         0.00  application=slowshop instance=a7-slowshop job=slowshop-actuator service_name=slowshop state=terminated
   Postgres active connections:
        29.00  
== 4. ONE REQUEST: a slow trace of this run
   { resource.service.name = "slowshop" && span.testid = "mystery-1" && span.http.route = "/api/products/{id}" && duration > 80ms }
   trace 05c2f62bc6a06f67e02ed3104a52289e
     +    0.0 ms  slowshop  GET /api/products/{id}                          141.6 ms
     +  140.7 ms  slowshop  SELECT slowshop.products                          0.2 ms
     +  140.9 ms  slowshop  SELECT slowshop.reviews                           0.1 ms
   server span 141.6 ms, all child spans together 0.3 ms, NOT in any child span: 141.2 ms
```

Screenshot `screens/assignment_slowshop_service.png` (523450 bytes)



# Lane 9 box re-run (i-0xxxxxxxxxxxxxxxx, 2026-11-19 ~00:10-00:30 UTC, own SlowShop on 8081, nothing shared)

verify.sh run on the lane box after 02_instrument_slowshop.sh restarted SlowShop with 02_otel_agent.env. Screenshots of this run: screens/lane9/. Two fixes followed (both re-run below):
- 15.4: with 16 report VUs the 3-connection pool never ran dry on an idle box (0 of 731 failed). The report scenario now has 40 VUs.
- 15.6: verify.sh searched Tempo without a time range and waited forever; Tempo search needs start/end. Fixed in verify.sh. The trace itself was always there (by id: 22 spans: 1 k6.run, 2 scenario, 5 vu, 14 iteration).


## lane 9: 15.2 Instrumenting SlowShop with the OpenTelemetry Java agent (no code)

```console
$ docker compose -p slowshop -f ../../../apps/slowshop/docker-compose.yml -f 02_slowshop.override.yaml config 2>/dev/null | grep -E 'COPY_FROM_BAGGAGE|OTEL_JAVAAGENT_EXTENSIONS|OTEL_ENABLED|CAPTURE_REQUEST_HEADERS|pyroscope-otel' | sort -u | head -8
        source: /home/ubuntu/k6c/pilot/repo/sections/15-server-observability/final/agents/pyroscope-otel-javaagent-extension.jar
        target: /opt/agents/pyroscope-otel-javaagent-extension.jar
      OTEL_ENABLED: "true"
      OTEL_INSTRUMENTATION_HTTP_SERVER_CAPTURE_REQUEST_HEADERS: X-Test-Id
      OTEL_JAVAAGENT_EXTENSIONS: /opt/agents/pyroscope-otel-javaagent-extension.jar
      OTEL_JAVA_EXPERIMENTAL_LOG_ATTRIBUTES_COPY_FROM_BAGGAGE_INCLUDE: '*'
      OTEL_JAVA_EXPERIMENTAL_SPAN_ATTRIBUTES_COPY_FROM_BAGGAGE_INCLUDE: '*'
  OTEL_ENABLED: "true"
```

```console
$ ./02_instrument_slowshop.sh verify
request: HTTP 200 in 0.019806s
trace id 94da3bb604f69ddc5f3ec4063f836aad   testid agent-check-000918   (waiting 15 s for the data to be shipped)

== 1. TRACE in Tempo
  slowshop  slowshop                                         0.41 ms  testid=agent-check-000918
  slowshop  SELECT slowshop                                  0.42 ms  testid=agent-check-000918
  slowshop  SELECT slowshop.products                         0.72 ms  testid=agent-check-000918
  slowshop  GET /api/products/{id}/recommendations          18.58 ms  testid=agent-check-000918
  slowshop  GET                                             11.84 ms  testid=agent-check-000918
  supplier  GET /supplier/recommendations/                  10.01 ms  testid=-

== 2. METRICS in Prometheus (from the agent, job k6-course/slowshop)
   /api/products = 450 requests
   /api/products/{id}/recommendations = 2 requests
   /api/products/{id} = 16 requests
   JVM series: 162

== 3. LOGS in Loki, filtered by the test id
   FAULT cache_stampede -> ON | level=warn trace_id=733511d8c94cc1d81412b9fdf27a4abd testid=agent-check-000918
   FAULT cache_stampede -> OFF | level=warn trace_id=2035dc4a40467ef86b79c2d4a808e24c testid=agent-check-000918

== 4. PROFILES in Pyroscope
   services: ['pyroscope', 'slowshop', 'supplier']
   block:contentions:count:contentions:count
   block:delay:nanoseconds:contentions:count
   goroutines:goroutine:count:goroutine:count
   memory:alloc_in_new_tlab_bytes:bytes:space:bytes
   memory:alloc_in_new_tlab_objects:count:space:bytes
   memory:alloc_objects:count:space:bytes
   memory:alloc_space:bytes:space:bytes
   memory:inuse_objects:count:space:bytes
   memory:inuse_space:bytes:space:bytes
   mutex:contentions:count:contentions:count
   mutex:contentions:count:mutex:count
   mutex:delay:nanoseconds:contentions:count
   mutex:delay:nanoseconds:mutex:count
   process_cpu:cpu:nanoseconds:cpu:nanoseconds
   process_cpu:samples:count:cpu:nanoseconds
```

Screenshot `screens/02_trace_from_one_curl.png` (145801 bytes)


## lane 9: 15.3 Server dashboards: JVM, pool, database, Redis

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=server-dash-1 03_server_dashboards.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ 'p(95)<400' p(95)=18.1ms
    ✓ 'p(95)<600' p(95)=10.17ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    ✓ login: 200
    ✓ cart: 201
    ✓ order: 201
    ✓ products: 200
    ✓ product: 200
    ✓ recommendations: 200
    http_req_duration..............: avg=6.75ms min=785.73µs med=4.94ms   max=52.87ms p(90)=14.89ms p(95)=17.38ms
      { expected_response:true }...: avg=6.75ms min=785.73µs med=4.94ms   max=52.87ms p(90)=14.89ms p(95)=17.38ms
      { scenario:browse }..........: avg=6.77ms min=785.73µs med=4.25ms   max=46.78ms p(90)=16.42ms p(95)=18.1ms 
      { scenario:buy }.............: avg=6.7ms  min=2.26ms   med=6.59ms   max=52.87ms p(90)=9.17ms  p(95)=10.17ms
    http_req_failed................: 0.00%  0 out of 4293
    http_reqs......................: 4293   39.024579/s
    iteration_duration.............: avg=721ms  min=14.84ms  med=798.91ms max=1.52s   p(90)=1.38s   p(95)=1.44s  
```

Screenshot `screens/03_slowshop_service.png` (516477 bytes)

Screenshot `screens/03_database_postgres.png` (356998 bytes)

Screenshot `screens/03_redis.png` (160906 bytes)

Screenshot `screens/03_host_containers.png` (330987 bytes)

Screenshot `screens/03_k6_side.png` (333277 bytes)


## lane 9: 15.4 Logs in Loki, filtered to one test run

Run once at 36 VUs on purpose: the lesson needs the 3-connection pool to be exhausted.

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=logs-demo-001148 --log-output=loki=http://localhost:3100/loki/api/v1/push,label.app=k6,label.testid=logs-demo-001148 04_logs_one_run.js 2>&1 | grep -E 'http_req_failed|http_reqs|✓|✗|↳' | cut -c1-150
    ✓ login: 200
    ✓ report: 200
    ✓ cart: 201
    ✓ order: 201
    http_req_failed................: 0.00%  0 out of 731
    http_reqs......................: 731    23.109679/s
```

```console
$ ./04_check_logs.sh logs-demo-001148
== 1. server lines of this run
   {service_name="slowshop"} | testid="logs-demo-001148"
   -> 4 lines
      FAULT small_pool -> ON | detected_level=warn scenario=setup trace_id=4ce0e7f7ee89ab7496521b103fe535ac
      Connection pool size is now 3 | detected_level=warn scenario=setup trace_id=4ce0e7f7ee89ab7496521b103fe535ac
      FAULT small_pool -> OFF | detected_level=warn scenario=teardown trace_id=772a10ad68cdc34807f135616fa4e187
== 2. server errors of this run
   {service_name="slowshop"} | testid="logs-demo-001148" | detected_level="error"
   -> 0 lines
== 3. server errors per scenario
== 4. k6's own lines
   {app="k6", testid="logs-demo-001148"}
   -> 2 lines
      run logs-demo-001148: fault small_pool ON for this test | detected_level=info
      run logs-demo-001148: fault small_pool OFF | detected_level=info
== 5. failed requests reported by k6
   {app="k6", testid="logs-demo-001148"} |= "request failed"
   -> 0 lines
```

Screenshot `screens/04_loki_server_errors_of_one_run.png` (77756 bytes)

Screenshot `screens/04_loki_k6_own_logs.png` (122739 bytes)


## lane 9: 15.5 Trace context from k6: finding the slow request's trace in Tempo

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=trace-demo-1 05_trace_context.js 2>&1 | grep -E 'SLOW|slow_requests|http_req_duration\.' | tail -8 | cut -c1-190
time="2026-11-19T00:12:50Z" level=info msg="SLOW GET /api/products 17ms status=200 trace_id=332a0ddff2d65ebbe3944e181affbc85" source=console
time="2026-11-19T00:12:52Z" level=info msg="SLOW GET /api/products/{id}/recommendations 18ms status=200 trace_id=3d71b5748f62e82ab2e3fcff4353e6f3" source=console
time="2026-11-19T00:12:58Z" level=info msg="SLOW GET /api/products/{id}/recommendations 18ms status=200 trace_id=6aa556b8fe8f7f515fad516c53fc8541" source=console
time="2026-11-19T00:12:59Z" level=info msg="SLOW GET /api/products/{id}/recommendations 17ms status=200 trace_id=f7f2d5a3c160f5f36b2985ae3fef3e34" source=console
time="2026-11-19T00:13:07Z" level=info msg="SLOW GET /api/products/{id}/recommendations 18ms status=200 trace_id=51588bb2be870b30cdb25124166a2a0a" source=console
time="2026-11-19T00:13:10Z" level=info msg="SLOW GET /api/products/{id}/recommendations 18ms status=200 trace_id=9204c127f9d96d19559b026f7759be88" source=console
    slow_requests..................: 55     1.3584/s
    http_req_duration..............: avg=5.72ms   min=477.91µs med=3.5ms    max=18.68ms  p(90)=14.36ms  p(95)=15.99ms 
```

```console
$ ./05_find_traces.sh trace-demo-1 9204c127f9d96d19559b026f7759be88
== 1. one exact request: 9204c127f9d96d19559b026f7759be88
      +    0.00 ms  slowshop  GET /api/products/{id}/recommendations                 17.54 ms
      +    0.18 ms  slowshop  SELECT slowshop                                         0.33 ms
      +    0.60 ms  slowshop  GET                                                    15.95 ms
      +    0.96 ms  supplier  GET /supplier/recommendations/                         15.45 ms
      +   16.72 ms  slowshop  SELECT slowshop.products                                0.56 ms
== 2. every trace of this run
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" }
   -> 20 traces (limit 20)
      0f8e57189f12d4f1c01d18b4c147c89e     14 ms  <root span not yet received> ?
      0cb97541c8bcca77e70459da0bace725     13 ms  <root span not yet received> ?
      089926b258dd8341b3656ca977f939ad     12 ms  <root span not yet received> ?
== 3. only the slow ones
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" && kind = server && duration > 100ms }
   -> 0 traces (limit 20)
== 4. slow requests of one endpoint
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 50ms }
   -> 0 traces (limit 20)
== 5. failed on the server
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.response.status_code >= 500 }
   -> 0 traces (limit 20)
== 6. time lost in the supplier
   { resource.service.name = "slowshop" && span.testid = "trace-demo-1" } && { resource.service.name = "supplier" && duration > 5ms }
   -> 20 traces (limit 20)
      215f3ecefd0611312486c86c9ffd2a76     16 ms  <root span not yet received> ?
      246c34812ad00281c368d7ce12a57507     15 ms  <root span not yet received> ?
      284e114f0a01aebb54d8102d011a3932     14 ms  <root span not yet received> ?
== 7. a slow SQL statement
   { span.testid = "trace-demo-1" && span.db.system.name = "postgresql" && duration > 20ms }
   -> 0 traces (limit 20)
```

Screenshot `screens/05_tempo_traceql_one_run.png` (81236 bytes)

Screenshot `screens/05_tempo_trace_logged_by_k6.png` (145006 bytes)


## lane 9: 15.6 k6 native tracing: spans per scenario and iteration

```console
$ k6 features
FEATURE                LIFECYCLE      DESCRIPTION
async-metric-context   Experimental   Propagate metric context through asynchronous operations
freeze-env             Experimental   Freeze __ENV object to prevent modifications from JS code
merge-run-tags         Experimental   Merge run tags across config layers instead of replacing
native-histograms      Experimental   Use native histograms for trend metrics
native-tracing         Experimental   Trace the test run, scenarios, VUs and iterations as spans
```

```console
$ k6 run --quiet --features native-tracing --traces-output=otel --tag testid=native-trace-1 06_native_tracing.js 2>&1 | grep -E 'level=|iterations\.\.|✓|✗' | cut -c1-190
time="2026-11-19T00:13:26Z" level=info msg="Experimental feature enabled" feature=native-tracing lifecycle=experimental
time="2026-11-19T00:13:28Z" level=error msg="Error: planted failure: iteration 3 of the search scenario\n\tat search (file:///home/ubuntu/k6c/pilot/repo/sections/15-server-observability/fina
    ✓ product 200
    ✓ search 200
    iterations.....................: 14     5.783282/s
```

```console
$ k6 run --quiet --features native-tracing --traces-output=otel=http://localhost:4318,proto=http 06_native_tracing.js 2>&1 | grep -E 'feature|iterations\.\.' | cut -c1-190
time="2026-11-19T00:13:28Z" level=info msg="Experimental feature enabled" feature=native-tracing lifecycle=experimental
    iterations.....................: 14     5.783567/s
```

Tempo needs up to a minute before a finished trace is searchable; the command waits for it.

```console
$ until curl -s -G localhost:3200/api/search --data-urlencode 'q={ resource.service.name = \k6\ }' | grep -q traceID; do sleep 5; done; curl -s -G localhost:3200/api/search --data-urlencode 'q={ resource.service.name = "k6" }' --data-urlencode limit=3 | python3 -c "
import json,sys,urllib.request
t = json.load(sys.stdin)['traces'][0]
print('trace', t['traceID'].zfill(32), t.get('rootServiceName'), t.get('rootTraceName'), t.get('durationMs'), 'ms')
tr = json.load(urllib.request.urlopen('http://localhost:3200/api/traces/' + t['traceID']))
rows = []
for b in tr['batches']:
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            at = {a['key']: list(a['value'].values())[0] for a in s.get('attributes', [])}
            rows.append((int(s['startTimeUnixNano']), s['name'], at.get('test.scenario', ''), at.get('test.vu', ''), at.get('test.iteration.number', ''), s.get('status', {}).get('code', '')))
for _, name, sc, vu, it, st in sorted(rows): print(f'  {name:10} scenario={sc:7} vu={vu:2} iteration={it:2} {st}')
print(len(rows), 'spans in ONE trace')"
```

Screenshot `screens/06_tempo_k6_native_trace.png` (70239 bytes)


## lane 9: 15.7 From p99 spike to trace to slow span

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=spike-demo-1 07_p99_to_span.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✗ 'p(99)<500' p(99)=2.59s
    ✓ products: 200
    ✓ product: 200
    ✓ login: 200
    ✓ cart: 201
    ✓ recommendations: 200
    ✓ order: 201
    http_req_duration..............: avg=63.75ms  min=428.52µs med=4.14ms   max=2.97s  p(90)=14.48ms  p(95)=16.59ms
      { expected_response:true }...: avg=63.75ms  min=428.52µs med=4.14ms   max=2.97s  p(90)=14.48ms  p(95)=16.59ms
      { scenario:browse }..........: avg=76.72ms  min=428.52µs med=3.93ms   max=2.97s  p(90)=15.19ms  p(95)=16.91ms
    http_req_failed................: 0.00%  0 out of 4502
    http_reqs......................: 4502   49.79859/s
    iteration_duration.............: avg=624.65ms min=13.05ms  med=520.37ms max=30.09s p(90)=527.21ms p(95)=2.79s  
time="2026-11-19T00:19:28Z" level=error msg="thresholds on metrics 'http_req_duration{scenario:browse}' have been crossed"
```

```console
$ ./07_follow_the_spike.sh spike-demo-1
== 1. client side: worst p99 and p50 over the run (ms)
         2950.1 ms p99  (all)
            4.9 ms p50  (all)
== 2. which request: worst p95 by name (ms)
         2958.9 ms  name=GET /api/products/{id}/recommendations
           23.6 ms  name=grafana annotation
            8.8 ms  name=POST /api/auth/login
            7.6 ms  name=POST /api/orders
== 3. server side: worst p95 by route (s -> shown as ms)
         4687.5 ms  http_route=/api/products/{id}/recommendations
         4590.3 ms  http_route=/api/cart/items
         2449.2 ms  http_route=/api/auth/login
         2428.8 ms  http_route=/api/orders
== 4. USE: what was the outgoing call doing (worst p95, ms)
         4687.5 ms  server_address=supplier
== 5. exemplars on the server histogram for that route (trace ids of real slow requests)
     46 exemplars; slowest:
         2947.5 ms  trace_id=450a788a35a958c635627c2707bda37d
         2825.2 ms  trace_id=3d7b5dc5e82d9e664ef607bbce9fa0b1
         2747.2 ms  trace_id=1f7aad3640a65caa511cc1cfc9900cfc
== 5b. the same by TraceQL
     { resource.service.name = "slowshop" && span.testid = "spike-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 1s }
     slowest trace: 450a788a35a958c635627c2707bda37d
== 6. the trace, span by span
     +     0.0 ms  slowshop  GET /api/products/{id}/recommendations      2947.5 ms  #############################
     +     0.2 ms  slowshop  SELECT slowshop                                0.2 ms  #
     +     0.6 ms  slowshop  GET                                         2945.9 ms  #############################
     +     1.0 ms  supplier  GET /supplier/recommendations/              2945.5 ms  #############################
     +  2946.8 ms  slowshop  SELECT slowshop.products                       0.5 ms  #
== 7. the server's warnings and errors of this run
     00:18:28 FAULT slow_supplier -> ON
     00:18:58 FAULT slow_supplier -> OFF
```

Screenshot `screens/07_step1_k6_p99_spike.png` (346254 bytes)

Screenshot `screens/07_step3_slowshop_service.png` (538419 bytes)

Screenshot `screens/07_step6_slow_trace.png` (144170 bytes)

Screenshot `screens/07_step7_logs.png` (131196 bytes)


## lane 9: 15.8 Profiles in Pyroscope: the flame graph of a load test

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=profile-demo-1 08_flamegraph_load.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ cart: 201
    ✓ order: 201
    ✓ recommendations: 200
    http_req_duration..............: avg=11.13ms min=368.96µs med=3.01ms  max=590.19ms p(90)=13.62ms p(95)=16.3ms 
      { expected_response:true }...: avg=11.13ms min=368.96µs med=3.01ms  max=590.19ms p(90)=13.62ms p(95)=16.3ms 
    http_req_failed................: 0.00% 0 out of 37490
    http_reqs......................: 37490 415.329544/s
    iteration_duration.............: avg=90.15ms min=59.92ms  med=67.14ms max=44s      p(90)=75.41ms p(95)=283.3ms
```

```console
$ python3 08_top_functions.py slowshop 3m cpu
cpu profile of {service_name="slowshop"}, last 3m: total 55.54 s

Top 12 by SELF time (where it burns)
   43.6%     24.21 s  org/springframework/security/crypto/bcrypt/BCrypt.encipher
    8.0%      4.43 s  ./usr/lib/x86_64-linux-gnu/libc.so.6
    1.1%      0.62 s  .itable stub
    0.7%      0.39 s  java/util/HashMap.getNode
    0.5%      0.30 s  libjvm.so.IndexSetIterator::advance_and_next
    0.5%      0.27 s  org/springframework/security/crypto/bcrypt/BCrypt.streamtowords
    0.5%      0.26 s  java/util/concurrent/ConcurrentHashMap.get
    0.4%      0.22 s  libc.so.6.epoll_ctl
    0.4%      0.22 s  org/springframework/security/crypto/bcrypt/BCrypt.key
    0.4%      0.20 s  java/lang/String.equals
    0.3%      0.19 s  org/apache/tomcat/util/threads/ThreadPoolExecutor.runWorker
    0.3%      0.19 s  libjvm.so.PhaseChaitin::Split

Top 12 of our own code (com.slowshop) by TOTAL time (who is responsible)
   69.4%     38.52 s  com/slowshop/web/RateLimitFilter.doFilterInternal
   69.2%     38.46 s  com/slowshop/web/LeakFilter.doFilterInternal
   45.4%     25.21 s  com/slowshop/user/UserController.login
    5.4%      3.01 s  com/slowshop/product/ProductController.recommendations
    3.2%      1.80 s  com/slowshop/supplier/SupplierClient.recommendedIds
    3.2%      1.78 s  com/slowshop/order/OrderController.checkout
    3.2%      1.78 s  com/slowshop/order/OrderService.checkout
    2.3%      1.27 s  com/slowshop/product/ProductController.list
    2.1%      1.18 s  com/slowshop/product/ProductRepository$$SpringCGLIB$$0.findByIds
    2.1%      1.18 s  com/slowshop/order/OrderService$$Lambda_.doInTransaction
    2.1%      1.17 s  com/slowshop/order/OrderService.lambda$checkout$0
    2.1%      1.17 s  com/slowshop/product/ProductRepository.findByIds
```

```console
$ python3 08_top_functions.py slowshop 3m lock
lock profile of {service_name="slowshop"}, last 3m: total 196.85 s

Top 12 by SELF time (where it burns)
  100.0%    196.85 s  com/slowshop/order/StockService.reserve
    0.0%      0.00 s  java/lang/Thread.run
    0.0%      0.00 s  java/lang/Thread.runWith
    0.0%      0.00 s  org/apache/tomcat/util/threads/TaskThread$WrappingRunnable.run
    0.0%      0.00 s  org/apache/tomcat/util/threads/ThreadPoolExecutor$Worker.run
    0.0%      0.00 s  org/apache/tomcat/util/threads/ThreadPoolExecutor.runWorker
    0.0%      0.00 s  org/apache/tomcat/util/net/SocketProcessorBase.run
    0.0%      0.00 s  org/apache/tomcat/util/net/NioEndpoint$SocketProcessor.doRun
    0.0%      0.00 s  org/apache/coyote/AbstractProtocol$ConnectionHandler.process
    0.0%      0.00 s  org/apache/coyote/AbstractProcessorLight.process
    0.0%      0.00 s  org/apache/coyote/http11/Http11Processor.service
    0.0%      0.00 s  org/apache/catalina/connector/CoyoteAdapter.service

Top 12 of our own code (com.slowshop) by TOTAL time (who is responsible)
  100.0%    196.85 s  com/slowshop/web/RateLimitFilter.doFilterInternal
  100.0%    196.85 s  com/slowshop/web/LeakFilter.doFilterInternal
  100.0%    196.85 s  com/slowshop/order/OrderController.checkout
  100.0%    196.85 s  com/slowshop/order/OrderService.checkout
  100.0%    196.85 s  com/slowshop/order/OrderService$$Lambda_.doInTransaction
  100.0%    196.85 s  com/slowshop/order/OrderService.lambda$checkout$0
  100.0%    196.85 s  com/slowshop/order/StockService.reserve
```

Screenshot `screens/08_pyroscope_cpu_flamegraph.png` (412205 bytes)

Screenshot `screens/08_pyroscope_lock_flamegraph.png` (257549 bytes)


## lane 9: 15.9 Baggage: labelling profiles by scenario

```console
$ docker compose -p qp-profiled -f 09_quickpizza_profiled.compose.yaml up -d 2>&1 | tail -1; sleep 5; curl -s -o /dev/null -w "QuickPizza on 3353: HTTP %{http_code}\n" localhost:3353/api/quotes
 Container qp-profiled-quickpizza-1 Started 
QuickPizza on 3353: HTTP 200
```

```console
$ source ../../../stack/observability/k6-otel.env && BASE_URL=http://localhost:3353 k6 run --quiet -o opentelemetry --tag testid=baggage-demo-1 09_baggage_profiles.js 2>&1 | grep -E 'http_reqs|✓|✗' | cut -c1-150
    ✓ quotes 200
    ✓ names 200
    ✓ pizza 200
    http_reqs......................: 22235  369.708173/s
```

```console
$ python3 09_profile_by_label.py quickpizza k6_scenario 3m
labels on quickpizza profiles: k6_name, k6_scenario, k6_test_run_id, namespace, pyroscope_spy, service_git_ref, service_name, service_repository

CPU seconds of quickpizza in the last 3m, by k6_scenario
     30.78 s   58.9%  order
     18.06 s   34.6%  (no label: not from k6)
      3.42 s    6.5%  browse
```

```console
$ python3 09_profile_by_label.py quickpizza k6_name 3m | tail -6

CPU seconds of quickpizza in the last 3m, by k6_name
     30.78 s   58.9%  POST /api/pizza
     18.06 s   34.6%  (no label: not from k6)
      1.88 s    3.6%  GET /api/quotes
      1.54 s    2.9%  GET /api/names
```

```console
$ python3 09_profile_by_label.py slowshop span_name 10m | tail -7
labels on slowshop profiles: jfr_event, pyroscope_spy, service_name, span_name

CPU seconds of slowshop in the last 10m, by span_name
     32.17 s   50.5%  POST
     19.74 s   31.0%  (no label: not from k6)
     11.79 s   18.5%  GET
      0.01 s    0.0%  slowshop
```

Screenshot `screens/09_pyroscope_by_scenario.png` (306694 bytes)

Screenshot `screens/09_pyroscope_order_scenario_only.png` (307241 bytes)


## lane 9: 15.10 Database view: slow query log, EXPLAIN, pg_stat_statements

```console
$ ./10_database_view.sh
(1 row)

== slow query log: on, threshold 20 ms
 pg_reload_conf 
----------------
 t
(1 row)

 log_min_duration_statement 
----------------------------
 20ms
(1 row)

== load with the fault ON (testid db-demo-002318)
    ✓ login 200
    ✓ orders 200
    http_req_duration..............: avg=19.54ms  min=4.94ms   med=18.33ms  max=52.09ms  p(90)=35.76ms  p(95)=36.43ms 
    http_reqs......................: 2501   82.71206/s

== pg_stat_statements: top 5 by total time
 calls | total_ms | mean_ms | rows |                                           query                                            
-------+----------+---------+------+--------------------------------------------------------------------------------------------
  1250 |    22047 |   17.64 | 1250 | SELECT count(*) FROM orders WHERE user_id = $1
  1250 |    18191 |   14.55 | 5203 | SELECT id, status, total, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC LIMIT
  1250 |       36 |    0.03 | 1250 | SELECT id, password_hash FROM users WHERE email = $1
     1 |       11 |   11.35 |    0 | DROP INDEX IF EXISTS idx_orders_user_id
    12 |        8 |    0.64 |   12 | SELECT pg_database_size($1)
(5 rows)

== slow query log lines in Loki: {container="slowshop-postgres-1"} |= "duration:" |= "FROM orders WHERE user_id"
   22 lines in the last 2 minutes; two of them:
    2026-11-19 00:23:47.985 UTC [1936] LOG:  duration: 20.347 ms  execute S_12: SELECT count(*) FROM orders WHERE user_id = $1
    2026-11-19 00:23:47.984 UTC [1939] LOG:  duration: 20.488 ms  execute S_12: SELECT count(*) FROM orders WHERE user_id = $1

== is the index there right now?
 idx_orders_user_id_exists 
---------------------------
                         0
(1 row)

== EXPLAIN without the index
NOTICE:  index "idx_orders_user_id" does not exist, skipping
                                                    QUERY PLAN                                                    
------------------------------------------------------------------------------------------------------------------
 Limit  (cost=13770.06..13770.07 rows=5 width=28) (actual time=19.114..19.116 rows=4 loops=1)
   Buffers: shared hit=11273
   ->  Sort  (cost=13770.06..13770.07 rows=5 width=28) (actual time=19.112..19.113 rows=4 loops=1)
         Sort Key: id DESC
         Sort Method: quicksort  Memory: 25kB
         Buffers: shared hit=11273
         ->  Seq Scan on orders  (cost=0.00..13770.00 rows=5 width=28) (actual time=0.446..19.077 rows=4 loops=1)
               Filter: (user_id = 4242)
               Rows Removed by Filter: 205482
               Buffers: shared hit=11270
 Planning:
   Buffers: shared hit=79
 Planning Time: 0.214 ms
 Execution Time: 19.149 ms
(14 rows)

== switch the fault off (CREATE INDEX), EXPLAIN again
NOTICE:  relation "idx_orders_user_id" already exists, skipping
                                                              QUERY PLAN                                                               
---------------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=24.26..24.28 rows=5 width=28) (actual time=0.093..0.095 rows=4 loops=1)
   Buffers: shared hit=10 read=3
   ->  Sort  (cost=24.26..24.28 rows=5 width=28) (actual time=0.076..0.077 rows=4 loops=1)
         Sort Key: id DESC
         Sort Method: quicksort  Memory: 25kB
         Buffers: shared hit=10 read=3
         ->  Bitmap Heap Scan on orders  (cost=4.46..24.21 rows=5 width=28) (actual time=0.032..0.052 rows=4 loops=1)
               Recheck Cond: (user_id = 4242)
               Heap Blocks: exact=4
               Buffers: shared hit=7 read=3
               ->  Bitmap Index Scan on idx_orders_user_id  (cost=0.00..4.46 rows=5 width=0) (actual time=0.023..0.024 rows=4 loops=1)
                     Index Cond: (user_id = 4242)
                     Buffers: shared hit=3 read=3
 Planning:
   Buffers: shared hit=90 read=1
 Planning Time: 0.260 ms
 Execution Time: 0.126 ms
(17 rows)

== slow query log: off
 pg_reload_conf 
----------------
 t
(1 row)

 log_min_duration_statement 
----------------------------
 -1
(1 row)

Grafana: dashboard 'Database (Postgres)', panels 'Rows read by sequential scans' and 'Top statements by time'.
```

Screenshot `screens/10_database_dashboard.png` (372425 bytes)

Screenshot `screens/10_slow_query_log_in_loki.png` (368607 bytes)


## lane 9: 15.11 Exemplars: clicking from a graph to a trace

```console
$ source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=exemplar-demo-1 11_exemplars.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ recommendations: 200
    http_req_duration..............: avg=38.84ms  min=419.05µs med=2.23ms   max=2.99s p(90)=14.45ms  p(95)=16.19ms 
      { expected_response:true }...: avg=38.84ms  min=419.05µs med=2.23ms   max=2.99s p(90)=14.45ms  p(95)=16.19ms 
    http_req_failed................: 0.00%  0 out of 3444
    http_reqs......................: 3444   57.128405/s
    iteration_duration.............: avg=432.62ms min=311.05ms med=318.81ms max=15s   p(90)=323.54ms p(95)=325.41ms
```

```console
$ ./11_show_exemplars.sh
== exemplars on http_server_request_duration_seconds_bucket, route /api/products/{id}/recommendations, last 10 minutes
   48 exemplars. Slowest five:
   00:19:01    2947.5 ms  bucket le=5      trace_id=450a788a35a958c635627c2707bda37d span_id=b46426defb99b11d
   00:24:43    2939.5 ms  bucket le=5      trace_id=f8582adf584b971f8ee78d2f21fe20db span_id=4b79576496b387c5
   00:24:38    2891.8 ms  bucket le=5      trace_id=771628d3149c5723e4a8b1bdaba64ec0 span_id=c6d693d666d54dd1
   00:18:37    2825.2 ms  bucket le=5      trace_id=3d7b5dc5e82d9e664ef607bbce9fa0b1 span_id=6f5e9558cda300d6
   00:18:53    2747.2 ms  bucket le=5      trace_id=1f7aad3640a65caa511cc1cfc9900cfc span_id=c38cf9b2009fc915

== the slowest one, opened in Tempo: 450a788a35a958c635627c2707bda37d
   slowshop  GET /api/products/{id}/recommendations          2947.5 ms   testid=spike-demo-1
   slowshop  SELECT slowshop                                    0.2 ms   testid=spike-demo-1
   slowshop  GET                                             2945.9 ms   testid=spike-demo-1
   supplier  GET /supplier/recommendations/                  2945.5 ms   testid=-
   slowshop  SELECT slowshop.products                           0.5 ms   testid=spike-demo-1

Grafana link: http://localhost:3000/explore?left=%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22query%22:%22450a788a35a958c635627c2707bda37d%22,%22queryType%22:%22traceql%22%7D%5D%7D
```

Screenshot `screens/11_exemplar_dots_on_duration_panel.png` (85901 bytes)

Screenshot `screens/11_trace_behind_the_exemplar.png` (143010 bytes)


## lane 9: Assignment: prove where the time goes (solution run)

```console
$ cd ../assignments && source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=mystery-1 mystery_load.js 2>&1 | grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170
    ✓ cart: 201
    ✓ order: 201
    ✓ recommendations: 200
    http_req_duration..............: avg=17.04ms  min=421.98µs med=3.63ms   max=485.22ms p(90)=101.42ms p(95)=102.29ms
      { expected_response:true }...: avg=17.04ms  min=421.98µs med=3.63ms   max=485.22ms p(90)=101.42ms p(95)=102.29ms
    http_req_failed................: 0.00%  0 out of 5646
    http_reqs......................: 5646   62.373269/s
    iteration_duration.............: avg=503.49ms min=11.32ms  med=521.13ms max=40s      p(90)=623.21ms p(95)=625.29ms
```

Thread dump taken 50 s into that run (`./solution/thread_dump.sh`):

```console
$ cat /tmp/k6c_thread_dump.txt
HTTP worker threads inside SlowShop code, by state / our frame / what they are doing:
    2  WAITING        ProductController.get:90                   top of stack: Unsafe.park
threads by pool name: {'http-nio--exec': 28, 'OkHttp host.docker.internal': 3, 'okhttp-dispatch': 3, 'Cleaner': 2, 'Okio Watchdog': 2, 'Catalina-utility': 2, 'OkHttp TaskRunner': 2, 'pricing-worker': 
```

```console
$ cd ../assignments && ACT_INSTANCE=slowshop SLOWSHOP_INSTANCE= ./solution/evidence.sh mystery-1
== 1. SYMPTOM, client side: p95 by request name, worst 30 s and best 30 s of the run (ms)
   worst:
       107.51  name=GET /api/products/{id}
        17.58  name=GET /api/products/{id}/recommendations
         6.63  name=POST /api/auth/login
         5.93  name=POST /api/orders
         4.48  name=POST /api/cart/items
         3.63  name=GET /api/products
   best:
        16.81  name=GET /api/products/{id}/recommendations
         6.38  name=POST /api/auth/login
         5.32  name=POST /api/orders
         4.23  name=POST /api/cart/items
         3.15  name=GET /api/products
         1.74  name=GET /api/products/{id}
== 2. AGREEMENT, server side: average duration by route, worst 30 s (ms)
       526.17  http_route=/api/products/{id}/recommendations
       223.52  http_route=/api/orders
       101.93  http_route=/api/products/{id}
         5.76  http_route=/api/auth/login
         2.54  http_route=/api/cart/items
== 3. RESOURCES (USE), peak during the run
   JVM process CPU (0..1):
         0.07  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop
   heap used / max:
         0.67  
   GC pause seconds per second:
         0.00  
   DB pool: active / max, pending:
         0.25  
         0.00  
   Tomcat busy threads (max 200):
        11.00  
   JVM threads by state (peak):
        49.00  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop state=timed-waiting
        19.00  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop state=runnable
         6.00  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop state=waiting
         4.00  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop state=blocked
         0.00  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop state=new
         0.00  application=slowshop instance=slowshop job=slowshop-actuator service_name=slowshop state=terminated
   Postgres active connections:
         7.00  
== 4. ONE REQUEST: a slow trace of this run
   { resource.service.name = "slowshop" && span.testid = "mystery-1" && span.http.route = "/api/products/{id}" && duration > 80ms }
   trace 063799067a336e731a289f35b9fafdad
     +    0.0 ms  slowshop  GET /api/products/{id}                          106.5 ms
     +  105.0 ms  slowshop  SELECT slowshop.products                          0.6 ms
     +  105.6 ms  slowshop  SELECT slowshop.reviews                           0.6 ms
   server span 106.5 ms, all child spans together 1.1 ms, NOT in any child span: 105.3 ms
```

Screenshot `screens/assignment_slowshop_service.png` (551943 bytes)


## 15.4 re-run with 40 report VUs (lane 9 box)

```console
    http_req_failed................: 12.16% 77 out of 633
    http_reqs......................: 633    19.028134/s
== 1. server lines of this run
   {service_name="slowshop"} | testid="logs-demo-l9"
   -> 70 lines
      FAULT small_pool -> ON | detected_level=warn scenario=setup trace_id=5514d5efcc814b48cd4a23809618aaea
      Connection pool size is now 3 | detected_level=warn scenario=setup trace_id=5514d5efcc814b48cd4a23809618aaea
      Database connection not available: Failed to obtain JDBC Connection | detected_level=error scenario=buy trace_id=e0209fcc5fe5d3985419e8ac46a60e45
== 2. server errors of this run
   {service_name="slowshop"} | testid="logs-demo-l9" | detected_level="error"
   -> 66 lines
      Database connection not available: Failed to obtain JDBC Connection | detected_level=error scenario=buy trace_id=e0209fcc5fe5d3985419e8ac46a60e45
      Database connection not available: Failed to obtain JDBC Connection | detected_level=error scenario=report trace_id=bc3d69b97040a1bf674264702cda42a6
      Database connection not available: Failed to obtain JDBC Connection | detected_level=error scenario=buy trace_id=5b6de1da9055c46866a58bfb95457f16
== 3. server errors per scenario
      {'scenario': 'buy'} 36
      {'scenario': 'report'} 30
== 4. k6's own lines
   {app="k6", testid="logs-demo-l9"}
   -> 38 lines
      run logs-demo-l9: fault small_pool ON for this test | detected_level=info
      request failed step=login status=503 trace_id=e0209fcc5fe5d3985419e8ac46a60e45 testid=logs-demo-l9 | detected_level=error
      request failed step=cart status=503 trace_id=5b6de1da9055c46866a58bfb95457f16 testid=logs-demo-l9 | detected_level=error
== 5. failed requests reported by k6
   {app="k6", testid="logs-demo-l9"} |= "request failed"
   -> 36 lines
      request failed step=login status=503 trace_id=e0209fcc5fe5d3985419e8ac46a60e45 testid=logs-demo-l9 | detected_level=error
      request failed step=cart status=503 trace_id=5b6de1da9055c46866a58bfb95457f16 testid=logs-demo-l9 | detected_level=error
      request failed step=cart status=503 trace_id=4df9b13f281b31f4b605206cf5fbb8bb testid=logs-demo-l9 | detected_level=error
== 6. the server's line for the same request (trace 85749b599ba4e184f32a2d662593a894)
```
