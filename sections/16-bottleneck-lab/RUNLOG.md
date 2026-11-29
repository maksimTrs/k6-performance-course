# Section 16 RUNLOG (build box, 2026-11-18)

Every block below is the unedited output of `bash run_lab.sh <file> <fault>` (via `bash run_all.sh`), lines cut at
170 characters, passing check lines kept. Target: the shared SlowShop on `localhost:8081` with telemetry on.

**The box was shared.** Nine other agents were running k6 tests, builds and containers on the same 16 cores
(load average 8 to 14), and SlowShop itself was restarted by its owner at least twice during these runs
(19:31 and 19:42 UTC). Treat the numbers as "the size of the effect", not as benchmarks. Known damage:
- Run 1 of this lab collided with the SlowShop owner's own fault measurements (both of us were switching faults
  on the same instance). Those results were thrown away.
- In run 2 the app container was restarted in the middle of the `missing_index` AFTER run (k6: `EOF`,
  `connection reset by peer`, 30 % failed). That round was repeated in run 3.
- The same restart (19:42:04 UTC) also hit round 16.3 of run 2: a restart switches every fault off, so the
  "before" run measured a healthy pool (the evidence showed `hikaricp_connections_max 20`) plus restart errors.
  Round 16.3 was repeated in run 5.
- Rounds 16.1, 16.2, 16.4, 16.5 and 16.6 were changed after run 2 (page-size split, order detail request,
  control scenario, old-generation metric, compact evidence) and repeated in run 3. Rounds 16.7, 16.8
  and 16.9 are from run 2 (after the restart, faults set again by the round itself).

Heavy/long runs in this section: 16.5 is a 3 minute soak, run twice (fault on, fault off). Everything else is
30 seconds per run at 20 to 600 requests per second.

Commands:
```
cd ~/k6c/a9/sections/16-bottleneck-lab
bash run_all.sh                 # run 2, all nine rounds, 19:40 to 19:56 UTC
bash run_all.sh 1 2 4 5 6       # run 3, 20:04 to 20:16 UTC
bash run_all.sh 1               # run 4 (16.1 again: 100-row page, threshold 6 ms)
bash run_all.sh 3               # run 5 (16.3 again, see above)
python3 final/10_before_after.py --all --write
```

## 16.1  n_plus_one  (run 4)
```
SQL statistics reset
=== BEFORE: fault n_plus_one is ON ===
fault n_plus_one -> on (HTTP 200)
       dropped_iterations
       ✓ 'count<100' count=0
       ✗ 'p(95)<6' p(95)=8.86ms
       ✓ 'p(95)<6' p(95)=2.53ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ the page is full
       http_req_duration..............: avg=4.15ms min=995.19µs med=4.86ms max=38.08ms p(90)=7.34ms p(95)=8.08ms
       http_req_failed................: 0.00%  0 out of 18002
       http_reqs......................: 18002  599.840044/s
       dropped_iterations.............: 0      0/s
   time="2026-11-18T20:20:01Z" level=error msg="thresholds on metrics 'http_req_duration{size:100}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# SQL: statements by number of CALLS (dashboard: Database (Postgres) > Top statements by calls per second)
 calls  | total_ms | mean_ms |                                           query
--------+----------+---------+--------------------------------------------------------------------------------------------
 631936 |     3922 |    0.01 | SELECT id, user_id, rating, text, created_at FROM reviews WHERE product_id = $1 ORDER BY i
  12038 |     6381 |    0.53 | SELECT count(*) FROM products WHERE 1=1
  12038 |     5133 |    0.43 | SELECT id, name, price, category, stock FROM products WHERE 1=1 ORDER BY id LIMIT $1 OFFSE
      8 |        5 |    0.66 | SELECT pg_database_size($1)
      4 |        0 |    0.01 | SELECT version()
(5 rows)
# Traces: open one GET /api/products trace in Grafana > Explore > Tempo and count the SELECT spans
   trace 107432d2ccd23793e2b39917cfed6ea 2 ms None
   trace 260670c351c3e7530330e5660d6f344 2 ms GET /api/products
   trace 8bb1406ba526f242331ab3464c2dff 1 ms GET /api/products
=== FIX: switch n_plus_one off ===
fault n_plus_one -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<100' count=0
       ✓ 'p(95)<6' p(95)=4.1ms
       ✓ 'p(95)<6' p(95)=2.02ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ the page is full
       http_req_duration..............: avg=2.1ms  min=933.26µs med=1.91ms max=9.09ms p(90)=3.1ms  p(95)=3.78ms
       http_req_failed................: 0.00%  0 out of 18001
       http_reqs......................: 18001  599.978373/s
       dropped_iterations.............: 0      0/s
   k6 exit code: 0
### n_plus_one
Change: one JOIN instead of one reviews query per product row
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 599.8 | 4.9 | 8.1 | 0.00 | 0 |
| after | 600.0 | 1.9 | 3.8 | 0.00 | 0 |
p95: 2.1x better. Throughput: same.
```

## 16.2  missing_index  (run 3)
```
SQL statistics reset
=== BEFORE: fault missing_index is ON ===
fault missing_index -> on (HTTP 200)
       dropped_iterations
       ✗ 'count<10' count=360
       http_req_duration{name:GET /api/orders}
       ✗ 'p(95)<25' p(95)=3.99s
       http_req_duration{name:GET /api/orders/:id}
       ✗ 'p(95)<25' p(95)=3.8s
       ✗ 'rate<0.01' rate=12.12%
       ✗ list is 200
         ↳  87% — ✓ 2298 / ✗ 343
       ✗ detail is the order we asked for
         ↳  88% — ✓ 2036 / ✗ 262
       http_req_duration................: avg=1.49s min=518.36µs med=1.13s    max=6.45s p(90)=3.57s p(95)=3.92s
         { name:GET /api/orders }.......: avg=1.66s min=30.67ms  med=1.31s    max=6.45s p(90)=3.64s p(95)=3.99s
         { name:GET /api/orders/:id }...: avg=1.33s min=518.36µs med=945.09ms max=6.06s p(90)=3.43s p(95)=3.8s
       http_req_failed..................: 12.12% 605 out of 4989
       http_reqs........................: 4989   155.853981/s
       dropped_iterations...............: 360    11.246228/s
   time="2026-11-18T20:06:09Z" level=error msg="thresholds on metrics 'dropped_iterations, http_req_duration{name:GET /api/orders/:id}, http_req_duration
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# SQL: indexes on orders
  indexname
-------------
 orders_pkey
(1 row)
# SQL: the plan (Seq Scan = no index is used)
                       QUERY PLAN
--------------------------------------------------------
 Limit (actual rows=7 loops=1)
   ->  Sort (actual rows=7 loops=1)
         Sort Key: created_at DESC
         Sort Method: quicksort  Memory: 25kB
         ->  Seq Scan on orders (actual rows=7 loops=1)
               Filter: (user_id = 2001)
               Rows Removed by Filter: 353899
 Planning Time: 0.334 ms
 Execution Time: 78.196 ms
(9 rows)
# SQL: sequential scans on orders since reset (dashboard: Database > Sequential scans per second, by table)
 relname | seq_scan | seq_tup_read | idx_scan
---------+----------+--------------+----------
 orders  |     2174 |    769391644 |     2775
(1 row)
=== FIX: switch missing_index off ===
fault missing_index -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:GET /api/orders}
       ✓ 'p(95)<25' p(95)=1.64ms
       http_req_duration{name:GET /api/orders/:id}
       ✓ 'p(95)<25' p(95)=1.5ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ list is 200
       ✓ detail is the order we asked for
       http_req_duration................: avg=997.77µs min=304.81µs med=906.27µs max=6.6ms  p(90)=1.47ms p(95)=1.61ms
         { name:GET /api/orders }.......: avg=1.06ms   min=500.01µs med=1.01ms   max=6.6ms  p(90)=1.52ms p(95)=1.64ms
         { name:GET /api/orders/:id }...: avg=865.51µs min=304.81µs med=785.12µs max=5.75ms p(90)=1.35ms p(95)=1.5ms
       http_req_failed..................: 0.00%  0 out of 6052
       http_reqs........................: 6052   199.976507/s
       dropped_iterations...............: 0      0/s
   k6 exit code: 0
### missing_index
Change: CREATE INDEX idx_orders_user_id ON orders (user_id)
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 155.9 | 1132.5 | 3922.2 | 12.13 | 360 |
| after | 200.0 | 0.9 | 1.6 | 0.00 | 0 |
p95: 2423.5x better. Throughput: 1.3x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.
```

## 16.3  small_pool  (run 5)
```
SQL statistics reset
=== BEFORE: fault small_pool is ON ===
fault small_pool -> on (HTTP 200)
       http_req_duration{name:GET /api/products}
       ✗ 'p(95)<100' p(95)=3.05s
       http_req_failed{name:GET /api/products}
       ✗ 'rate<0.01' rate=49.22%
       ✗ status is 200
         ↳  50% — ✓ 847 / ✗ 821
       ✗ not a 503 from the pool
         ↳  50% — ✓ 847 / ✗ 821
       http_req_duration..............: avg=2.44s min=602.99µs med=2.94s max=7.4s  p(90)=3.02s p(95)=3.15s
         { name:GET /api/products }...: avg=2.61s min=1.6ms    med=3s    max=5.96s p(90)=3s    p(95)=3.05s
       http_req_failed................: 44.07% 934 out of 2119
         { name:GET /api/products }...: 49.22% 821 out of 1668
       http_reqs......................: 2119   65.209524/s
       dropped_iterations.............: 133    4.092905/s
   time="2026-11-18T20:28:38Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/products}, http_req_failed{name:GET /api/products}
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: the pool (dashboard: SlowShop service > Database connection pool (HikariCP))
hikaricp_connections 3.0
hikaricp_connections_active 3.0
hikaricp_connections_max 3.0
hikaricp_connections_pending 194.0
hikaricp_connections_timeout_total 1149.0
# actuator: time waiting for a connection
hikaricp_connections_acquire_seconds_count 2836886
hikaricp_connections_acquire_seconds_sum 9222.730655395
hikaricp_connections_acquire_seconds_max 3.012573203
# SQL: who holds the connections
 state  | count | oldest_s
--------+-------+----------
 active |     3 |      0.7
 idle   |    21 |    108.0
(2 rows)
=== FIX: switch small_pool off ===
fault small_pool -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<100' p(95)=2.66ms
       http_req_failed{name:GET /api/products}
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ not a 503 from the pool
       http_req_duration..............: avg=29.51ms min=651.08µs med=2.01ms max=613.18ms p(90)=2.7ms  p(95)=354.24ms
         { name:GET /api/products }...: avg=2.08ms  min=1.29ms   med=2.06ms max=4.82ms   p(90)=2.52ms p(95)=2.66ms
       http_req_failed................: 0.00%  0 out of 2252
         { name:GET /api/products }...: 0.00%  0 out of 1801
       http_reqs......................: 2252   74.632688/s
   k6 exit code: 0
### small_pool
Change: connection pool 3 -> 20
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 65.2 | 2940.3 | 3152.8 | 44.08 | 133 |
| after | 74.6 | 2.0 | 354.2 | 0.00 | 0 |
p95: 8.9x better. Throughput: 1.1x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.
```

## 16.4  thread_starve  (run 3)
```
SQL statistics reset
=== BEFORE: fault thread_starve is ON ===
fault thread_starve -> on (HTTP 200)
       dropped_iterations
       ✗ 'count<10' count=95
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<100' p(95)=3.25ms
       http_req_duration{name:GET /api/products/:id}
       ✗ 'p(95)<100' p(95)=5s
       http_req_waiting{name:GET /api/products/:id}
       ✗ 'p(95)<100' p(95)=5s
       ✓ list is 200
       ✗ product is 200
         ↳  49% — ✓ 396 / ✗ 409
       http_req_duration..................: avg=1.86s   min=1.49ms   med=3.21ms max=5s       p(90)=5s     p(95)=5s
         { name:GET /api/products }.......: avg=7.17ms  min=1.49ms   med=2.19ms max=367.66ms p(90)=2.92ms p(95)=3.25ms
         { name:GET /api/products/:id }...: avg=3.94s   min=102.11ms med=4.99s  max=5s       p(90)=5s     p(95)=5s
       http_req_failed....................: 23.98% 409 out of 1705
       http_reqs..........................: 1705   48.758859/s
       dropped_iterations.................: 95     2.716769/s
   time="2026-11-18T20:07:20Z" level=error msg="thresholds on metrics 'dropped_iterations, http_req_duration{name:GET /api/products/:id}, http_req_waitin
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: JVM threads by state (dashboard: SlowShop service > Threads by state, App executor)
jvm_threads_states_threads{state="blocked"} 0.0
jvm_threads_states_threads{state="new"} 0.0
jvm_threads_states_threads{state="runnable"} 11.0
jvm_threads_states_threads{state="terminated"} 0.0
jvm_threads_states_threads{state="timed-waiting"} 96.0
jvm_threads_states_threads{state="waiting"} 130.0
# actuator: Tomcat worker threads busy
tomcat_threads_busy_threads 128.0
tomcat_threads_config_max_threads 200.0
# CPU of the app while it is 'slow' (dashboard: SlowShop service > CPU). 1.0 = all cores
process_cpu_usage 0.0
# thread dump: threads sleeping inside the small pool : 2
# thread dump: request threads waiting for that pool  : 126
	at java.base@21.0.13/java.util.concurrent.locks.LockSupport.park(Unknown Source)
	at java.base@21.0.13/java.util.concurrent.FutureTask.awaitDone(Unknown Source)
	at java.base@21.0.13/java.util.concurrent.FutureTask.get(Unknown Source)
	at com.slowshop.product.ProductController.get(ProductController.java:90)
	at java.base@21.0.13/java.lang.invoke.LambdaForm$DMH/0x000070148cd5d400.invokeVirtual(LambdaForm$DMH)
	at java.base@21.0.13/java.lang.invoke.LambdaForm$MH/0x000070148ce53800.invoke(LambdaForm$MH)
	at java.base@21.0.13/java.lang.invoke.Invokers$Holder.invokeExact_MT(Invokers$Holder)
=== FIX: switch thread_starve off ===
fault thread_starve -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<100' p(95)=2.6ms
       http_req_duration{name:GET /api/products/:id}
       ✓ 'p(95)<100' p(95)=1.13ms
       http_req_waiting{name:GET /api/products/:id}
       ✓ 'p(95)<100' p(95)=1.07ms
       ✓ product is 200
       ✓ list is 200
       http_req_duration..................: avg=1.4ms    min=462.64µs med=1.4ms    max=6.99ms p(90)=2.23ms p(95)=2.42ms
         { name:GET /api/products }.......: avg=2.01ms   min=1.24ms   med=1.96ms   max=6.99ms p(90)=2.41ms p(95)=2.6ms
         { name:GET /api/products/:id }...: avg=801.65µs min=462.64µs med=751.39µs max=3.88ms p(90)=1.01ms p(95)=1.13ms
       http_req_failed....................: 0.00%  0 out of 1801
       http_reqs..........................: 1801   60.028216/s
       dropped_iterations.................: 0      0/s
   k6 exit code: 0
### thread_starve
Change: no blocking sleep on the 2-thread executor
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 48.8 | 3.2 | 5000.7 | 23.99 | 95 |
| after | 60.0 | 1.4 | 2.4 | 0.00 | 0 |
p95: 2066.3x better. Throughput: 1.2x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.
```

## 16.5  memory_leak  (run 3)
```
SQL statistics reset
=== BEFORE: fault memory_leak is ON ===
fault memory_leak -> on (HTTP 200)
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<50' p(95)=3.26ms
       server_leak_mb
       ✗ 'max<1' max=225.015625
       server_old_gen_growth_mb
       ✗ 'value<60' value=209
       ✓ status is 200
       server_leak_mb.................: avg=112.515625 min=0.015625  med=112.515625 max=225.015625 p(90)=202.515625 p(95)=213.765625
       server_old_gen_growth_mb.......: 209    min=-5.975235  max=209
       server_old_gen_mb..............: avg=163.142885 min=73.001198 med=123.242317 max=287.976433 p(90)=287.976433 p(95)=287.976433
       http_req_duration..............: avg=1.86ms     min=521.24µs  med=1.63ms     max=39.88ms    p(90)=2.73ms     p(95)=3.26ms
         { name:GET /api/products }...: avg=1.86ms     min=1.13ms    med=1.63ms     max=39.88ms    p(90)=2.73ms     p(95)=3.26ms
       http_req_failed................: 0.00%  0 out of 14439
       http_reqs......................: 14439  80.21557/s
   time="2026-11-18T20:10:55Z" level=error msg="thresholds on metrics 'server_leak_mb, server_old_gen_growth_mb' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 160s into the run) ===
# actuator: heap and the leak gauge (dashboard: SlowShop service > Heap, GC pause time per second)
slowshop_leak_bytes 2.097152E8
heap used 310 MB of 512 MB
jvm_gc_pause_seconds_count{action="end of minor GC",cause="CodeCache GC Threshold",gc="G1 Young Generation"} 1
jvm_gc_pause_seconds_sum{action="end of minor GC",cause="CodeCache GC Threshold",gc="G1 Young Generation"} 0.012
jvm_gc_pause_seconds_count{action="end of minor GC",cause="G1 Evacuation Pause",gc="G1 Young Generation"} 39
jvm_gc_pause_seconds_sum{action="end of minor GC",cause="G1 Evacuation Pause",gc="G1 Young Generation"} 0.204
jvm_gc_pause_seconds_count{action="end of minor GC",cause="G1 Humongous Allocation",gc="G1 Young Generation"} 1
jvm_gc_pause_seconds_sum{action="end of minor GC",cause="G1 Humongous Allocation",gc="G1 Young Generation"} 0.004
# Prometheus: heap in use (MB), lowest value per minute for the last 4 minutes. In a healthy app the lows stay level.
         311.71
         234.31
         332.43
         355.16
=== FIX: switch memory_leak off ===
fault memory_leak -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<50' p(95)=2.96ms
       server_leak_mb
       ✓ 'max<1' max=0
       server_old_gen_growth_mb
       ✓ 'value<60' value=-202.256927
       ✓ status is 200
       server_leak_mb.................: avg=0         min=0         med=0         max=0          p(90)=0         p(95)=0
       server_old_gen_growth_mb.......: -202.256927 min=-202.256927 max=0
       server_old_gen_mb..............: avg=98.144204 min=85.719505 med=89.476433 max=287.976433 p(90)=89.476433 p(95)=109.326433
       http_req_duration..............: avg=1.9ms     min=439.2µs   med=1.73ms    max=27.19ms    p(90)=2.52ms    p(95)=2.95ms
         { name:GET /api/products }...: avg=1.9ms     min=1.11ms    med=1.74ms    max=27.19ms    p(90)=2.52ms    p(95)=2.96ms
       http_req_failed................: 0.00%       0 out of 14438
       http_reqs......................: 14438       80.209704/s
   k6 exit code: 0
### memory_leak
Change: the audit list is no longer kept for ever
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 80.2 | 1.6 | 3.3 | 0.00 | 0 |
| after | 80.2 | 1.7 | 3.0 | 0.00 | 0 |
p95: 1.1x better. Throughput: same.
```

## 16.6  slow_supplier  (run 3)
```
SQL statistics reset
=== BEFORE: fault slow_supplier is ON ===
fault slow_supplier -> on (HTTP 200)
       http_req_duration{name:GET /api/products/:id/recommendations}
       ✗ 'p(95)<1000' p(95)=1.5s
       ✗ 'rate<0.01' rate=100.00%
       ✗ status is 200
         ↳  0% — ✓ 0 / ✗ 601
       ✗ got a list
         ↳  0% — ✓ 0 / ✗ 601
       client_timeouts....................................: 601     19.078506/s
       http_req_duration..................................: avg=1.5s min=1.49s med=1.5s max=1.5s p(90)=1.5s p(95)=1.5s
         { name:GET /api/products/:id/recommendations }...: avg=1.5s min=1.49s med=1.5s max=1.5s p(90)=1.5s p(95)=1.5s
       http_req_failed....................................: 100.00% 601 out of 601
       http_reqs..........................................: 601     19.078506/s
   time="2026-11-18T20:14:32Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/products/:id/recommendations}, http_req_failed' ha
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: outgoing calls to the supplier (dashboard: SlowShop service > Outgoing HTTP (supplier) p95)
http_client_requests_seconds_count{method="GET",status="200",uri="/supplier/recommendations/{id}"} 1551
http_client_requests_seconds_sum{method="GET",status="200",uri="/supplier/recommendations/{id}"} 2364.258253525
http_client_requests_seconds_count{method="PUT",status="200",uri="/admin/slow"} 4
http_client_requests_seconds_sum{method="PUT",status="200",uri="/admin/slow"} 0.073193739
http_client_requests_seconds_max{method="GET",status="200",uri="/supplier/recommendations/{id}"} 2.999669344
http_client_requests_seconds_max{method="PUT",status="200",uri="/admin/slow"} 0.002508324
# actuator: Tomcat threads busy (they all wait for the supplier)
tomcat_threads_busy_threads 53.0
tomcat_threads_config_max_threads 200.0
# Traces: the long span is the CLIENT call to supplier, not our code
   trace 9e54df549844da66aaee2b661a638e3b 2999 ms None
   trace 83f3a7cc4611cb0e685dae423cdd48df 2980 ms None
   trace b551e4aa212ce8a3a2084236d4d111c 2875 ms None
=== FIX: switch slow_supplier off ===
fault slow_supplier -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/products/:id/recommendations}
       ✓ 'p(95)<1000' p(95)=16.53ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ got a list
       http_req_duration..................................: avg=11.82ms min=6.11ms med=11.89ms max=19.26ms p(90)=16.23ms p(95)=16.53ms
         { name:GET /api/products/:id/recommendations }...: avg=11.82ms min=6.11ms med=11.89ms max=19.26ms p(90)=16.23ms p(95)=16.53ms
       http_req_failed....................................: 0.00%  0 out of 601
       http_reqs..........................................: 601    20.023945/s
   k6 exit code: 0
### slow_supplier
Change: 800 ms client timeout with a local fallback
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 19.1 | 1500.2 | 1500.9 | 100.00 | 0 |
| after | 20.0 | 11.9 | 16.5 | 0.00 | 0 |
p95: 90.8x better. Throughput: same.
```

## 16.7  cache_stampede  (run 2)
```
SQL statistics reset
=== BEFORE: fault cache_stampede is ON ===
fault cache_stampede -> on (HTTP 200)
       http_req_duration{name:GET /api/reports/top-products}
       ✗ 'p(95)<100' p(95)=364.92ms
       ✓ 'p(99)<1500' p(99)=405.62ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       http_req_duration..........................: med=1.39ms p(90)=342.22ms p(95)=364.92ms p(99)=405.62ms max=427.56ms
         { name:GET /api/reports/top-products }...: med=1.39ms p(90)=342.22ms p(95)=364.92ms p(99)=405.62ms max=427.56ms
       http_req_failed............................: 0.00%  0 out of 1200
       http_reqs..................................: 1200   39.997902/s
   time="2026-11-18T19:52:04Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/reports/top-products}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: cache hits and misses (many misses per expiry = stampede)
slowshop_report_cache_total{application="slowshop",result="hit"} 689.0
slowshop_report_cache_total{application="slowshop",result="miss"} 331.0
# SQL: the heavy report query: how many times did it run?
 calls | total_ms | mean_ms |                                           query
-------+----------+---------+--------------------------------------------------------------------------------------------
   155 |    52043 |  335.76 | SELECT p.id, p.name, p.category, sum(oi.qty) AS units, sum(oi.qty * oi.price) AS revenue F
     8 |        4 |    0.52 | SELECT pg_database_size($1)
     2 |        2 |    0.86 | SELECT name, setting, COALESCE(unit, $1), COALESCE(short_desc, $2), vartype, pending_resta
     2 |        0 |    0.15 | SELECT pg_database.datname as datname, tmp.mode as mode, COALESCE(count, $1) as count FROM
     2 |        0 |    0.10 | SELECT COUNT(*) AS segments, SUM(size) AS size FROM pg_ls_waldir() WHERE name ~ $1
(5 rows)
=== FIX: switch cache_stampede off ===
fault cache_stampede -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/reports/top-products}
       ✓ 'p(95)<100' p(95)=1.59ms
       ✓ 'p(99)<1500' p(99)=2.76ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       http_req_duration..........................: med=914.49µs p(90)=1.41ms p(95)=1.59ms p(99)=2.76ms max=265.83ms
         { name:GET /api/reports/top-products }...: med=914.49µs p(90)=1.41ms p(95)=1.59ms p(99)=2.76ms max=265.83ms
       http_req_failed............................: 0.00%  0 out of 1200
       http_reqs..................................: 1200   39.999711/s
   k6 exit code: 0
### cache_stampede
Change: 60 s TTL and one recompute per expiry (lock)
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 40.0 | 1.4 | 364.9 | 0.00 | 0 |
| after | 40.0 | 0.9 | 1.6 | 0.00 | 0 |
p95: 229.3x better. Throughput: same.
```

## 16.8  lock_contention  (run 2)
```
SQL statistics reset
=== BEFORE: fault lock_contention is ON ===
fault lock_contention -> on (HTTP 200)
       dropped_iterations
       ✗ 'count<10' count=209
       http_req_duration{name:POST /api/orders}
       ✗ 'p(95)<150' p(95)=2.54s
       ✓ 'rate<0.01' rate=0.00%
       ✓ item added
       ✓ order created
       http_req_duration..............: avg=1.45s min=1.28ms  med=1.55s max=4.06s p(90)=2.32s p(95)=2.54s
         { name:POST /api/orders }....: avg=1.57s min=44.11ms med=1.57s max=3.5s  p(90)=2.38s p(95)=2.54s
       http_req_failed................: 0.00%  0 out of 1784
       http_reqs......................: 1784   51.622912/s
       dropped_iterations.............: 209    6.047751/s
   time="2026-11-18T19:53:14Z" level=error msg="thresholds on metrics 'dropped_iterations, http_req_duration{name:POST /api/orders}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: threads BLOCKED on a monitor (dashboard: SlowShop service > Threads by state)
jvm_threads_states_threads{application="slowshop",state="blocked"} 19.0
jvm_threads_states_threads{application="slowshop",state="runnable"} 11.0
# thread dump: who waits for which lock (flame graph: Grafana > Explore > Pyroscope > slowshop > lock profile)
# thread dump: threads in state BLOCKED: 19
   java.lang.Thread.State: BLOCKED
	at com.slowshop.order.StockService.reserve(StockService.java:33)
	- waiting to lock <20023f09> (a java.lang.Object) owned by "http-nio-8081-exec-173" t@245
	at com.slowshop.order.OrderService.lambda$checkout$0(OrderService.java:48)
	at com.slowshop.order.OrderService$$Lambda/0x000070148cd750c8.doInTransaction(Unknown Source)
	- locked <4daa4343> (a sun.nio.ch.Util$2)
	- locked <48713765> (a sun.nio.ch.EPollSelectorImpl)
=== FIX: switch lock_contention off ===
fault lock_contention -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:POST /api/orders}
       ✓ 'p(95)<150' p(95)=5.02ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ item added
       ✓ order created
       http_req_duration..............: avg=2.35ms min=854.16µs med=1.97ms max=36.17ms p(90)=4.1ms  p(95)=4.82ms
         { name:POST /api/orders }....: avg=2.88ms min=1.55ms   med=2.17ms max=36.17ms p(90)=3.91ms p(95)=5.02ms
       http_req_failed................: 0.00%  0 out of 2200
       http_reqs......................: 2200   72.123324/s
       dropped_iterations.............: 0      0/s
   k6 exit code: 0
### lock_contention
Change: no global synchronized block around the stock update
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 51.6 | 1556.1 | 2541.4 | 0.00 | 209 |
| after | 72.1 | 2.0 | 4.8 | 0.00 | 0 |
p95: 526.8x better. Throughput: 1.4x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.
```

## 16.9  rate_limit  (run 2)
```
SQL statistics reset
=== BEFORE: fault rate_limit is ON ===
fault rate_limit -> on (HTTP 200)
       ✓ 'rate<0.01' rate=0.00%
       rate_limited
       ✗ 'rate<0.01' rate=49.98%
       ✓ status is 200 or 429
       ✓ 429 carries Retry-After
       rate_limited...................: 49.98% 1500 out of 3001
       rate_limited_duration..........: avg=545.24µs min=237.4µs  med=409.98µs max=17.25ms p(90)=892.32µs p(95)=1.09ms
       http_req_duration..............: avg=747.53µs min=237.4µs  med=601.15µs max=17.25ms p(90)=1.34ms   p(95)=1.69ms
       http_req_failed................: 0.00%  0 out of 3001
       http_reqs......................: 3001   100.029203/s
   time="2026-11-18T19:54:20Z" level=error msg="thresholds on metrics 'rate_limited' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: requests answered with 429
slowshop_rate_limited_total{application="slowshop"} 999.0
# actuator: server-side request counts by status
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="CLIENT_ERROR",status="429",uri="/api/products/{id}"} 1000
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/**"} 7
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/actuator/metrics/{requiredMetric
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/actuator/prometheus"} 86
=== FIX: switch rate_limit off ===
fault rate_limit -> off (HTTP 200)
=== AFTER ===
       ✓ 'rate<0.01' rate=0.00%
       rate_limited
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200 or 429
       ✓ 429 carries Retry-After
       rate_limited...................: 0.00%  0 out of 3001
       http_req_duration..............: avg=686.22µs min=453.66µs med=619.31µs max=3ms    p(90)=935.07µs p(95)=1.08ms
       http_req_failed................: 0.00%  0 out of 3001
       http_reqs......................: 3001   100.027971/s
   k6 exit code: 0
### rate_limit
Change: limiter off for the test client (it was a rule, not a bug)
| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 100.0 | 0.6 | 1.7 | 0.00 | 0 |
| after | 100.0 | 0.6 | 1.1 | 0.00 | 0 |
p95: 1.6x better. Throughput: same.
```

## 16.10  `python3 final/10_before_after.py --all --write`  (results/WRITEUP.md)
```
# Bottleneck lab: before and after

### cache_stampede
Change: 60 s TTL and one recompute per expiry (lock)
Response times: name:GET /api/reports/top-products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 40.0 | 1.4 | 364.9 | 0.00 | 0 |
| after | 40.0 | 0.9 | 1.6 | 0.00 | 0 |

p95: 229.3x better. Throughput: same.

### lock_contention
Change: no global synchronized block around the stock update
Response times: name:POST /api/orders

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 51.6 | 1573.9 | 2542.0 | 0.00 | 209 |
| after | 72.1 | 2.2 | 5.0 | 0.00 | 0 |

p95: 505.5x better. Throughput: 1.4x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.

### memory_leak
Change: the audit list is no longer kept for ever
Response times: name:GET /api/products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 80.2 | 1.6 | 3.3 | 0.00 | 0 |
| after | 80.2 | 1.7 | 3.0 | 0.00 | 0 |

p95: 1.1x better. Throughput: same.

### missing_index
Change: CREATE INDEX idx_orders_user_id ON orders (user_id)
Response times: name:GET /api/orders

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 155.9 | 1313.1 | 3993.8 | 12.13 | 360 |
| after | 200.0 | 1.0 | 1.6 | 0.00 | 0 |

p95: 2432.6x better. Throughput: 1.3x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.

### n_plus_one
Change: one JOIN instead of one reviews query per product row
Response times: size:100

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 599.8 | 6.5 | 8.9 | 0.00 | 0 |
| after | 600.0 | 2.6 | 4.1 | 0.00 | 0 |

p95: 2.2x better. Throughput: same.

### rate_limit
Change: limiter off for the test client (it was a rule, not a bug)
Response times: all requests

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 100.0 | 0.6 | 1.7 | 0.00 | 0 |
| after | 100.0 | 0.6 | 1.1 | 0.00 | 0 |

p95: 1.6x better. Throughput: same.

### slow_supplier
Change: 800 ms client timeout with a local fallback
Response times: name:GET /api/products/:id/recommendations

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 19.1 | 1500.2 | 1500.9 | 100.00 | 0 |
| after | 20.0 | 11.9 | 16.5 | 0.00 | 0 |

p95: 90.8x better. Throughput: same.

### small_pool
Change: connection pool 3 -> 20
Response times: name:GET /api/products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 65.2 | 3000.7 | 3057.0 | 44.08 | 133 |
| after | 74.6 | 2.1 | 2.7 | 0.00 | 0 |

p95: 1147.2x better. Throughput: 1.1x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.

### thread_starve
Change: no blocking sleep on the 2-thread executor
Response times: name:GET /api/products/:id

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 48.8 | 4999.8 | 5000.9 | 23.99 | 95 |
| after | 60.0 | 0.8 | 1.1 | 0.00 | 0 |

p95: 4397.0x better. Throughput: 1.2x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.
```

## 16.6 by hand: the retry storm (`bash fault.sh on slow_supplier; k6 run -e RETRIES=1 final/06_slow_downstream.js`)
```
fault slow_supplier -> on (HTTP 200)
    client_timeouts....................................: 1172    35.298786/s
    retries............................................: 586     17.649393/s
    http_req_failed....................................: 100.00% 1172 out of 1172
    http_reqs..........................................: 1172    35.298786/s
fault slow_supplier -> off (HTTP 200)
```
Without retries the same 30 seconds sent 601 requests; one retry per timeout sent 1172. Nothing got better.

## Assignment: `bash assignments/mystery.sh plant; k6 run assignments/mixed_probe.js; bash assignments/mystery.sh reveal`
```
a fault is planted. Run the probe.
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'count<50' count=0
    http_req_duration{name:GET /api/orders}
    ✗ 'p(95)<100' p(95)=111.71ms
    http_req_duration{name:GET /api/products}
    ✓ 'p(95)<100' p(95)=3.28ms
    http_req_duration{name:GET /api/products/:id}
    ✓ 'p(95)<100' p(95)=1.46ms
    http_req_duration{name:GET /api/products/:id/recommendations}
    ✓ 'p(95)<300' p(95)=16.79ms
    http_req_duration{name:GET /api/reports/top-products}
    ✓ 'p(95)<200' p(95)=1.45ms
    http_req_duration{name:POST /api/orders}
    ✓ 'p(95)<200' p(95)=3.88ms
    ✓ 'rate<0.01' rate=0.00%
      { name:GET /api/orders }.........................: med=86.58ms  p(95)=111.71ms p(99)=125.48ms max=151.14ms
      { name:GET /api/products }.......................: med=2.42ms   p(95)=3.28ms   p(99)=3.67ms   max=6.27ms
      { name:POST /api/orders }........................: med=2.38ms   p(95)=3.88ms   p(99)=4.49ms   max=9.48ms
    http_reqs..........................................: 10488  172.170028/s
time="2026-11-18T20:19:18Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/orders}' have been crossed"
the fault was: missing_index
fixed: missing_index
```
Only one of the eight possible faults was drawn in this run (missing_index); the other seven rows of
`assignments/solution.md` are taken from the lesson rounds above, not from separate probe runs. VERIFY: run the
probe once per fault before recording the assignment walkthrough.

## Evidence that needs a browser (not captured here)
The evidence script prints the same facts from the actuator, psql, Prometheus and Tempo that the Grafana panels
show, and LESSONS.md names the panel for each fault. The panels themselves (and the Pyroscope flame graphs for
16.5 and 16.8) were NOT opened and screenshotted by this agent. VERIFY on camera: SlowShop service > "Threads by
state", "Database connection pool (HikariCP)", "Heap"; Database (Postgres) > "Top statements by calls per second",
"Sequential scans per second, by table"; Pyroscope lock and alloc profiles of `slowshop`.
The trace evidence for 16.1 was changed after run 4 from "slowest list traces" (which printed 1 to 2 ms traces
and proved nothing) to a TraceQL count of outgoing calls per request, and re-run:
```
$ bash evidence.sh n_plus_one | tail -4
# Traces: requests with more than 50 database calls in ONE trace (TraceQL: {kind=client} | count() > 50). Open one in Grafana > Explore > Tempo
   trace 4723f0199f3369372aec9da42425d066 GET /api/products 8 ms, outgoing calls in this one request: [52]
   trace 47235b520ae1532ba1e8533c1aea5714 GET /api/products 183 ms, outgoing calls in this one request: [52]
   trace 47237c635e53bef3fdaae724a0789313 GET /api/products 2 ms, outgoing calls in this one request: [52]
```
(52 = the 50-row pages of the earlier runs; the same query with `> 90` returned 100-row requests with 102 calls.)
So the 16.1 block above still shows the OLD trace lines.

## Note on the per-lesson summaries above
The `### <fault>` table printed at the end of each round block was produced by the first version of
`10_before_after.py`, which used the response times of ALL requests of the script. The script now reports the
request the lesson is about (`FOCUS`), and the 16.10 block above is the output of the current version, re-run
on the same summary files. Where the two differ (small_pool, thread_starve, missing_index, n_plus_one,
lock_contention), the 16.10 block is the one to quote.

## Lane 10 box re-run (i-0xxxxxxxxxxxxxxxx, m7i.2xlarge, 8 vCPU, own SlowShop), 2026-11-19 00:23-00:40 UTC

`bash run_all.sh` after lane 10's changes (fresh=true reports in 03_pool_exhaustion.js). Notes:
- 01_n_plus_one at the old defaults (600 req/s, p95<6 ms) saturated this 8-vCPU box with the fault on (both page sizes failed, 473 dropped), so the lesson now runs at RATE 300 with p95<8 ms; the re-run of that round is the second block below.
- 02_missing_index on this box (200,000 seeded orders): only the order list fails (37 ms), the detail stays fast, nothing dropped.
```

################ lesson 16.1  n_plus_one
SQL statistics reset
=== BEFORE: fault n_plus_one is ON ===
fault n_plus_one -> on (HTTP 200)
       dropped_iterations
       ✗ 'count<100' count=473
       ✗ 'p(95)<6' p(95)=901.45ms
       ✗ 'p(95)<6' p(95)=171.04ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ the page is full
       http_req_duration..............: avg=132.47ms min=1ms    med=9.24ms max=1.46s    p(90)=601.19ms p(95)=760.09ms
       http_req_failed................: 0.00%  0 out of 17529
       http_reqs......................: 17529  584.171124/s
       dropped_iterations.............: 473    15.763189/s
   time="2026-11-19T00:24:04Z" level=error msg="thresholds on metrics 'dropped_iterations, http_req_duration{size:100}, http_req_duration{size:5}' have b
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# SQL: statements by number of CALLS (dashboard: Database (Postgres) > Top statements by calls per second)
 calls  | total_ms | mean_ms |                                           query                                            
--------+----------+---------+--------------------------------------------------------------------------------------------
 587166 |     7881 |    0.01 | SELECT id, user_id, rating, text, created_at FROM reviews WHERE product_id = $1 ORDER BY i
  11581 |    16156 |    1.40 | SELECT count(*) FROM products WHERE $1=$2
  11581 |    13810 |    1.19 | SELECT id, name, price, category, stock FROM products WHERE $3=$4 ORDER BY id LIMIT $1 OFF
      8 |        8 |    1.02 | SELECT pg_database_size($1)
      4 |        0 |    0.01 | SELECT version()
(5 rows)

# Traces: requests with more than 50 database calls in ONE trace (TraceQL: {kind=client} | count() > 50). Open one in Grafana > Explore > Tempo
   (no such trace)
=== FIX: switch n_plus_one off ===
fault n_plus_one -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<100' count=0
       ✓ 'p(95)<6' p(95)=3.19ms
       ✓ 'p(95)<6' p(95)=1.87ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ the page is full
       http_req_duration..............: avg=1.89ms min=908.19µs med=1.78ms max=12.93ms p(90)=2.71ms p(95)=2.96ms
       http_req_failed................: 0.00%  0 out of 18002
       http_reqs......................: 18002  599.952474/s
       dropped_iterations.............: 0      0/s
   k6 exit code: 0
### n_plus_one
Change: one JOIN instead of one reviews query per product row
Response times: size:100

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 584.2 | 13.2 | 901.5 | 0.00 | 473 |
| after | 600.0 | 2.3 | 3.2 | 0.00 | 0 |

p95: 281.9x better. Throughput: same.


################ lesson 16.2  missing_index
SQL statistics reset
=== BEFORE: fault missing_index is ON ===
fault missing_index -> on (HTTP 200)
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:GET /api/orders}
       ✗ 'p(95)<25' p(95)=37.23ms
       http_req_duration{name:GET /api/orders/:id}
       ✓ 'p(95)<25' p(95)=1.64ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ list is 200
       ✓ detail is the order we asked for
       http_req_duration................: avg=16.49ms  min=518.13µs med=6.61ms   max=71.22ms p(90)=34.55ms p(95)=35.97ms
         { name:GET /api/orders }.......: avg=32.13ms  min=23.21ms  med=31.98ms  max=64.22ms p(90)=35.98ms p(95)=37.23ms
         { name:GET /api/orders/:id }...: avg=997.25µs min=518.13µs med=837.02µs max=13.65ms p(90)=1.42ms  p(95)=1.64ms 
       http_req_failed..................: 0.00%  0 out of 6052
       http_reqs........................: 6052   198.851872/s
       dropped_iterations...............: 0      0/s
   time="2026-11-19T00:25:10Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/orders}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# SQL: indexes on orders
  indexname  
-------------
 orders_pkey
(1 row)

# SQL: the plan (Seq Scan = no index is used)
                       QUERY PLAN                       
--------------------------------------------------------
 Limit (actual rows=6 loops=1)
   ->  Sort (actual rows=6 loops=1)
         Sort Key: created_at DESC
         Sort Method: quicksort  Memory: 25kB
         ->  Seq Scan on orders (actual rows=6 loops=1)
               Filter: (user_id = 2001)
               Rows Removed by Filter: 199994
 Planning Time: 0.260 ms
 Execution Time: 16.725 ms
(9 rows)

# SQL: sequential scans on orders since reset (dashboard: Database > Sequential scans per second, by table)
 relname | seq_scan | seq_tup_read | idx_scan 
---------+----------+--------------+----------
 orders  |     3833 |    766600000 |     1922
(1 row)

=== FIX: switch missing_index off ===
fault missing_index -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:GET /api/orders}
       ✓ 'p(95)<25' p(95)=1.93ms
       http_req_duration{name:GET /api/orders/:id}
       ✓ 'p(95)<25' p(95)=1.77ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ list is 200
       ✓ detail is the order we asked for
       http_req_duration................: avg=1.15ms min=368.52µs med=1.05ms   max=6.97ms p(90)=1.73ms p(95)=1.9ms 
         { name:GET /api/orders }.......: avg=1.23ms min=568.53µs med=1.17ms   max=4.64ms p(90)=1.78ms p(95)=1.93ms
         { name:GET /api/orders/:id }...: avg=1ms    min=368.52µs med=880.93µs max=4.03ms p(90)=1.6ms  p(95)=1.77ms
       http_req_failed..................: 0.00%  0 out of 6052
       http_reqs........................: 6052   199.71411/s
       dropped_iterations...............: 0      0/s
   k6 exit code: 0
### missing_index
Change: CREATE INDEX idx_orders_user_id ON orders (user_id)
Response times: name:GET /api/orders

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 198.9 | 32.0 | 37.2 | 0.00 | 0 |
| after | 199.7 | 1.2 | 1.9 | 0.00 | 0 |

p95: 19.2x better. Throughput: same.


################ lesson 16.3  small_pool
SQL statistics reset
=== BEFORE: fault small_pool is ON ===
fault small_pool -> on (HTTP 200)
       http_req_duration{name:GET /api/products}
       ✗ 'p(95)<100' p(95)=3s
       http_req_failed{name:GET /api/products}
       ✗ 'rate<0.01' rate=22.46%
       ✗ status is 200
         ↳  77% — ✓ 1325 / ✗ 384
       ✗ not a 503 from the pool
         ↳  77% — ✓ 1325 / ✗ 384
       http_req_duration..............: avg=1.93s min=1.89ms med=1.66s max=5.61s p(90)=3s    p(95)=3s   
         { name:GET /api/products }...: avg=1.9s  min=1.89ms med=1.6s  max=5.61s p(90)=3s    p(95)=3s   
       http_req_failed................: 22.50% 486 out of 2160
         { name:GET /api/products }...: 22.46% 384 out of 1709
       http_reqs......................: 2160   66.0768/s
       dropped_iterations.............: 91     2.783791/s
   time="2026-11-19T00:26:18Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/products}, http_req_failed{name:GET /api/products}
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: the pool (dashboard: SlowShop service > Database connection pool (HikariCP))
hikaricp_connections 3.0
hikaricp_connections_active 3.0
hikaricp_connections_max 3.0
hikaricp_connections_pending 163.0
hikaricp_connections_timeout_total 276.0
# actuator: time waiting for a connection
hikaricp_connections_acquire_seconds_count 997487
hikaricp_connections_acquire_seconds_sum 3995.204333602
hikaricp_connections_acquire_seconds_max 3.001220945
# SQL: who holds the connections
 state  | count | oldest_s 
--------+-------+----------
 active |     3 |      0.1
 idle   |     1 |      4.9
(2 rows)

=== FIX: switch small_pool off ===
fault small_pool -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<100' p(95)=6.11ms
       http_req_failed{name:GET /api/products}
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ not a 503 from the pool
       http_req_duration..............: avg=80.04ms min=1.61ms med=2.75ms max=916.13ms p(90)=383.52ms p(95)=508.65ms
         { name:GET /api/products }...: avg=3.1ms   min=1.61ms med=2.57ms max=20.01ms  p(90)=5.01ms   p(95)=6.11ms  
       http_req_failed................: 0.00%  0 out of 2252
         { name:GET /api/products }...: 0.00%  0 out of 1801
       http_reqs......................: 2252   74.315764/s
   k6 exit code: 0
### small_pool
Change: connection pool 3 -> 20
Response times: name:GET /api/products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 66.1 | 1602.7 | 3001.9 | 22.50 | 91 |
| after | 74.3 | 2.6 | 6.1 | 0.00 | 0 |

p95: 491.0x better. Throughput: 1.1x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.


################ lesson 16.4  thread_starve
SQL statistics reset
=== BEFORE: fault thread_starve is ON ===
fault thread_starve -> on (HTTP 200)
       dropped_iterations
       ✗ 'count<10' count=95
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<100' p(95)=3.35ms
       http_req_duration{name:GET /api/products/:id}
       ✗ 'p(95)<100' p(95)=5s
       http_req_waiting{name:GET /api/products/:id}
       ✗ 'p(95)<100' p(95)=5s
       ✓ list is 200
       ✗ product is 200
         ↳  49% — ✓ 396 / ✗ 410
       http_req_duration..................: avg=1.86s    min=1.56ms   med=3.31ms max=5s       p(90)=5s     p(95)=5s    
         { name:GET /api/products }.......: avg=8.43ms   min=1.56ms   med=2.42ms max=409.17ms p(90)=3.12ms p(95)=3.35ms
         { name:GET /api/products/:id }...: avg=3.94s    min=102.68ms med=4.99s  max=5s       p(90)=5s     p(95)=5s    
       http_req_failed....................: 24.01% 410 out of 1707
       http_reqs..........................: 1707   48.769001/s
       dropped_iterations.................: 95     2.714151/s
   time="2026-11-19T00:27:29Z" level=error msg="thresholds on metrics 'dropped_iterations, http_req_duration{name:GET /api/products/:id}, http_req_waitin
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: JVM threads by state (dashboard: SlowShop service > Threads by state, App executor)
jvm_threads_states_threads{state="blocked"} 0.0
jvm_threads_states_threads{state="new"} 0.0
jvm_threads_states_threads{state="runnable"} 11.0
jvm_threads_states_threads{state="terminated"} 0.0
jvm_threads_states_threads{state="timed-waiting"} 95.0
jvm_threads_states_threads{state="waiting"} 130.0
# actuator: Tomcat worker threads busy
tomcat_threads_busy_threads 127.0
tomcat_threads_config_max_threads 200.0
# CPU of the app while it is 'slow' (dashboard: SlowShop service > CPU). 1.0 = all cores
process_cpu_usage 0.0
# thread dump: threads sleeping inside the small pool : 2
# thread dump: request threads waiting for that pool  : 126
	at java.base@21.0.13/java.util.concurrent.locks.LockSupport.park(Unknown Source)
	at java.base@21.0.13/java.util.concurrent.FutureTask.awaitDone(Unknown Source)
	at java.base@21.0.13/java.util.concurrent.FutureTask.get(Unknown Source)
	at com.slowshop.product.ProductController.get(ProductController.java:90)
	at java.base@21.0.13/java.lang.invoke.LambdaForm$DMH/0x00007bcb6cdf0000.invokeVirtual(LambdaForm$DMH)
	at java.base@21.0.13/java.lang.invoke.LambdaForm$MH/0x00007bcb6c6e9800.invoke(LambdaForm$MH)
	at java.base@21.0.13/java.lang.invoke.Invokers$Holder.invokeExact_MT(Invokers$Holder)
=== FIX: switch thread_starve off ===
fault thread_starve -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<100' p(95)=3.21ms
       http_req_duration{name:GET /api/products/:id}
       ✓ 'p(95)<100' p(95)=2.39ms
       http_req_waiting{name:GET /api/products/:id}
       ✓ 'p(95)<100' p(95)=2.32ms
       ✓ product is 200
       ✓ list is 200
       http_req_duration..................: avg=2.08ms min=776.61µs med=2.1ms  max=3.68ms p(90)=2.86ms p(95)=3.04ms
         { name:GET /api/products }.......: avg=2.49ms min=1.58ms   med=2.45ms max=3.68ms p(90)=3.04ms p(95)=3.21ms
         { name:GET /api/products/:id }...: avg=1.68ms min=776.61µs med=1.65ms max=3.05ms p(90)=2.26ms p(95)=2.39ms
       http_req_failed....................: 0.00%  0 out of 1801
       http_reqs..........................: 1801   60.024409/s
       dropped_iterations.................: 0      0/s
   k6 exit code: 0
### thread_starve
Change: no blocking sleep on the 2-thread executor
Response times: name:GET /api/products/:id

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 48.8 | 4999.8 | 5000.8 | 24.02 | 95 |
| after | 60.0 | 1.7 | 2.4 | 0.00 | 0 |

p95: 2090.9x better. Throughput: 1.2x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.


################ lesson 16.5  memory_leak
SQL statistics reset
=== BEFORE: fault memory_leak is ON ===
fault memory_leak -> on (HTTP 200)
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<50' p(95)=3.02ms
       server_leak_mb
       ✗ 'max<1' max=225.015625
       server_old_gen_growth_mb
       ✗ 'value<60' value=182.631157
       ✓ status is 200
       server_leak_mb.................: avg=112.51727  min=0.046875  med=112.515625 max=225.015625 p(90)=202.515625 p(95)=213.765625
       server_old_gen_growth_mb.......: 182.631157 min=-6.709061  max=182.631157
       server_old_gen_mb..............: avg=142.633381 min=71.636215 med=109.367439 max=260.976433 p(90)=226.576433 p(95)=260.976433
       http_req_duration..............: avg=2.35ms     min=687.04µs  med=2.34ms     max=33.15ms    p(90)=2.88ms     p(95)=3.02ms    
         { name:GET /api/products }...: avg=2.35ms     min=1.31ms    med=2.34ms     max=19.43ms    p(90)=2.88ms     p(95)=3.02ms    
       http_req_failed................: 0.00%      0 out of 14439
       http_reqs......................: 14439      80.215327/s
   time="2026-11-19T00:31:05Z" level=error msg="thresholds on metrics 'server_leak_mb, server_old_gen_growth_mb' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 160s into the run) ===
# actuator: heap and the leak gauge (dashboard: SlowShop service > Heap, GC pause time per second)
slowshop_leak_bytes 2.09698816E8
heap used 408 MB of 512 MB
jvm_gc_pause_seconds_count{action="end of minor GC",cause="CodeCache GC Threshold",gc="G1 Young Generation"} 1
jvm_gc_pause_seconds_sum{action="end of minor GC",cause="CodeCache GC Threshold",gc="G1 Young Generation"} 0.007
jvm_gc_pause_seconds_count{action="end of minor GC",cause="G1 Evacuation Pause",gc="G1 Young Generation"} 37
jvm_gc_pause_seconds_sum{action="end of minor GC",cause="G1 Evacuation Pause",gc="G1 Young Generation"} 0.275
jvm_gc_pause_seconds_count{action="end of minor GC",cause="Metadata GC Threshold",gc="G1 Young Generation"} 1
jvm_gc_pause_seconds_sum{action="end of minor GC",cause="Metadata GC Threshold",gc="G1 Young Generation"} 0.016
# Prometheus: heap in use (MB), lowest value per minute for the last 4 minutes. In a healthy app the lows stay level.
         116.56  
         100.14  
         176.37  
         210.04  
=== FIX: switch memory_leak off ===
fault memory_leak -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/products}
       ✓ 'p(95)<50' p(95)=2.98ms
       server_leak_mb
       ✓ 'max<1' max=0
       server_old_gen_growth_mb
       ✓ 'value<60' value=-169
       ✓ status is 200
       server_leak_mb.................: avg=0          min=0         med=0         max=0          p(90)=0          p(95)=0         
       server_old_gen_growth_mb.......: -169   min=-169       max=2 
       server_old_gen_mb..............: avg=172.660643 min=91.976433 med=91.976433 max=262.976433 p(90)=262.976433 p(95)=262.976433
       http_req_duration..............: avg=2.33ms     min=561.27µs  med=2.35ms    max=9.88ms     p(90)=2.86ms     p(95)=2.98ms    
         { name:GET /api/products }...: avg=2.34ms     min=1.3ms     med=2.35ms    max=9.88ms     p(90)=2.86ms     p(95)=2.98ms    
       http_req_failed................: 0.00%  0 out of 14439
       http_reqs......................: 14439  80.21541/s
   k6 exit code: 0
### memory_leak
Change: the audit list is no longer kept for ever
Response times: name:GET /api/products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 80.2 | 2.3 | 3.0 | 0.00 | 0 |
| after | 80.2 | 2.4 | 3.0 | 0.00 | 0 |

p95: same. Throughput: same.


################ lesson 16.6  slow_supplier
SQL statistics reset
=== BEFORE: fault slow_supplier is ON ===
fault slow_supplier -> on (HTTP 200)
       http_req_duration{name:GET /api/products/:id/recommendations}
       ✗ 'p(95)<1000' p(95)=1.5s
       ✗ 'rate<0.01' rate=100.00%
       ✗ status is 200
         ↳  0% — ✓ 0 / ✗ 601
       ✗ got a list
         ↳  0% — ✓ 0 / ✗ 601
       client_timeouts....................................: 601     19.07858/s
       http_req_duration..................................: avg=1.5s min=1.49s med=1.5s max=1.5s p(90)=1.5s p(95)=1.5s
         { name:GET /api/products/:id/recommendations }...: avg=1.5s min=1.49s med=1.5s max=1.5s p(90)=1.5s p(95)=1.5s
       http_req_failed....................................: 100.00% 601 out of 601
       http_reqs..........................................: 601     19.07858/s
   time="2026-11-19T00:34:41Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/products/:id/recommendations}, http_req_failed' ha
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: outgoing calls to the supplier (dashboard: SlowShop service > Outgoing HTTP (supplier) p95)
http_client_requests_seconds_count{method="GET",status="200",uri="/supplier/recommendations/{id}"} 349
http_client_requests_seconds_sum{method="GET",status="200",uri="/supplier/recommendations/{id}"} 869.725769553
http_client_requests_seconds_count{method="PUT",status="200",uri="/admin/slow"} 2
http_client_requests_seconds_sum{method="PUT",status="200",uri="/admin/slow"} 0.116820188
http_client_requests_seconds_max{method="GET",status="200",uri="/supplier/recommendations/{id}"} 3.001039832
http_client_requests_seconds_max{method="PUT",status="200",uri="/admin/slow"} 0.003506937
# actuator: Tomcat threads busy (they all wait for the supplier)
tomcat_threads_busy_threads 53.0
tomcat_threads_config_max_threads 200.0
# Traces: the long span is the CLIENT call to supplier, not our code
   (no traces found)
=== FIX: switch slow_supplier off ===
fault slow_supplier -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/products/:id/recommendations}
       ✓ 'p(95)<1000' p(95)=19.04ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ got a list
       http_req_duration..................................: avg=13.96ms min=7.87ms med=13.81ms max=19.99ms p(90)=18.32ms p(95)=19.04ms
         { name:GET /api/products/:id/recommendations }...: avg=13.96ms min=7.87ms med=13.81ms max=19.99ms p(90)=18.32ms p(95)=19.04ms
       http_req_failed....................................: 0.00%  0 out of 601
       http_reqs..........................................: 601    20.023526/s
   k6 exit code: 0
### slow_supplier
Change: 800 ms client timeout with a local fallback
Response times: name:GET /api/products/:id/recommendations

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 19.1 | 1500.1 | 1500.8 | 100.00 | 0 |
| after | 20.0 | 13.8 | 19.0 | 0.00 | 0 |

p95: 78.8x better. Throughput: same.


################ lesson 16.7  cache_stampede
SQL statistics reset
=== BEFORE: fault cache_stampede is ON ===
fault cache_stampede -> on (HTTP 200)
       http_req_duration{name:GET /api/reports/top-products}
       ✗ 'p(95)<100' p(95)=115.86ms
       ✓ 'p(99)<1500' p(99)=142.34ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       http_req_duration..........................: med=2.05ms p(90)=104.95ms p(95)=115.86ms p(99)=142.34ms max=161.94ms
         { name:GET /api/reports/top-products }...: med=2.05ms p(90)=104.95ms p(95)=115.86ms p(99)=142.34ms max=161.94ms
       http_req_failed............................: 0.00%  0 out of 1201
       http_reqs..................................: 1201   40.031043/s
   time="2026-11-19T00:35:47Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/reports/top-products}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: cache hits and misses (many misses per expiry = stampede)
slowshop_report_cache_total{result="hit"} 714.0
slowshop_report_cache_total{result="miss"} 988.0
# SQL: the heavy report query: how many times did it run?
 calls | total_ms | mean_ms |                                           query                                            
-------+----------+---------+--------------------------------------------------------------------------------------------
    86 |     9973 |  115.96 | SELECT p.id, p.name, p.category, sum(oi.qty) AS units, sum(oi.qty * oi.price) AS revenue F
     8 |        4 |    0.54 | SELECT pg_database_size($1)
     2 |        2 |    0.85 | SELECT name, setting, COALESCE(unit, $1), COALESCE(short_desc, $2), vartype, pending_resta
     2 |        0 |    0.16 | SELECT pg_database.datname as datname, tmp.mode as mode, COALESCE(count, $1) as count FROM
     2 |        0 |    0.14 | SELECT COUNT(*) AS segments, SUM(size) AS size FROM pg_ls_waldir() WHERE name ~ $1
(5 rows)

=== FIX: switch cache_stampede off ===
fault cache_stampede -> off (HTTP 200)
=== AFTER ===
       http_req_duration{name:GET /api/reports/top-products}
       ✓ 'p(95)<100' p(95)=2.48ms
       ✓ 'p(99)<1500' p(99)=2.68ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       http_req_duration..........................: med=1.89ms p(90)=2.36ms p(95)=2.48ms p(99)=2.68ms max=104.15ms
         { name:GET /api/reports/top-products }...: med=1.89ms p(90)=2.36ms p(95)=2.48ms p(99)=2.68ms max=104.15ms
       http_req_failed............................: 0.00%  0 out of 1200
       http_reqs..................................: 1200   39.99871/s
   k6 exit code: 0
### cache_stampede
Change: 60 s TTL and one recompute per expiry (lock)
Response times: name:GET /api/reports/top-products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 40.0 | 2.1 | 115.9 | 0.00 | 0 |
| after | 40.0 | 1.9 | 2.5 | 0.00 | 0 |

p95: 46.6x better. Throughput: same.


################ lesson 16.8  lock_contention
SQL statistics reset
=== BEFORE: fault lock_contention is ON ===
fault lock_contention -> on (HTTP 200)
       dropped_iterations
       ✗ 'count<10' count=217
       http_req_duration{name:POST /api/orders}
       ✗ 'p(95)<150' p(95)=2.6s
       ✓ 'rate<0.01' rate=0.28%
       ✗ item added
         ↳  99% — ✓ 830 / ✗ 4
       ✗ order created
         ↳  99% — ✓ 833 / ✗ 1
       http_req_duration..............: avg=1.48s min=1.71ms med=1.59s max=4.3s  p(90)=2.35s p(95)=2.55s
         { name:POST /api/orders }....: avg=1.59s min=2.28ms med=1.62s max=3.5s  p(90)=2.44s p(95)=2.6s 
       http_req_failed................: 0.28%  5 out of 1768
       http_reqs......................: 1768   51.058683/s
       dropped_iterations.............: 217    6.266818/s
   time="2026-11-19T00:36:57Z" level=error msg="thresholds on metrics 'dropped_iterations, http_req_duration{name:POST /api/orders}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: threads BLOCKED on a monitor (dashboard: SlowShop service > Threads by state)
jvm_threads_states_threads{state="blocked"} 19.0
jvm_threads_states_threads{state="runnable"} 11.0
# thread dump: who waits for which lock (flame graph: Grafana > Explore > Pyroscope > slowshop > lock profile)
# thread dump: threads in state BLOCKED: 19
   java.lang.Thread.State: BLOCKED
	at com.slowshop.order.StockService.reserve(StockService.java:32)
	- waiting to lock <154e8ccb> (a java.lang.Object) owned by "http-nio-8081-exec-107" t@328
	at com.slowshop.order.OrderService.lambda$checkout$0(OrderService.java:48)
	at com.slowshop.order.OrderService$$Lambda/0x00007bcb6cda5450.doInTransaction(Unknown Source)
	- locked <31f87127> (a sun.nio.ch.Util$2)
	- locked <4c41bb3b> (a sun.nio.ch.EPollSelectorImpl)
=== FIX: switch lock_contention off ===
fault lock_contention -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<10' count=0
       http_req_duration{name:POST /api/orders}
       ✓ 'p(95)<150' p(95)=5.73ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ item added
       ✓ order created
       http_req_duration..............: avg=3.66ms min=1.32ms med=3.63ms max=7.03ms  p(90)=5.28ms p(95)=5.61ms 
         { name:POST /api/orders }....: avg=3.95ms min=1.47ms med=4.04ms max=7.03ms  p(90)=5.46ms p(95)=5.73ms 
       http_req_failed................: 0.00%  0 out of 2202
       http_reqs......................: 2202   72.027903/s
       dropped_iterations.............: 0      0/s
   k6 exit code: 0
### lock_contention
Change: no global synchronized block around the stock update
Response times: name:POST /api/orders

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 51.1 | 1628.9 | 2607.1 | 0.28 | 217 |
| after | 72.0 | 4.0 | 5.7 | 0.00 | 0 |

p95: 454.9x better. Throughput: 1.4x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.


################ lesson 16.9  rate_limit
SQL statistics reset
=== BEFORE: fault rate_limit is ON ===
fault rate_limit -> on (HTTP 200)
       ✓ 'rate<0.01' rate=0.00%
       rate_limited
       ✗ 'rate<0.01' rate=49.53%
       ✓ status is 200 or 429
       ✓ 429 carries Retry-After
       rate_limited...................: 49.53% 1486 out of 3000
       rate_limited_duration..........: avg=703.55µs min=300.04µs med=676.12µs max=6.66ms p(90)=988.32µs p(95)=1.07ms
       http_req_duration..............: avg=1.01ms   min=300.04µs med=871.73µs max=6.66ms p(90)=1.74ms   p(95)=1.98ms
       http_req_failed................: 0.00%  0 out of 3000
       http_reqs......................: 3000   99.997187/s
   time="2026-11-19T00:38:03Z" level=error msg="thresholds on metrics 'rate_limited' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# actuator: requests answered with 429
slowshop_rate_limited_total 986.0
# actuator: server-side request counts by status
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="CLIENT_ERROR",status="429",uri="/api/products/{id}"} 986
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/actuator/metrics/{requiredMetric
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/actuator/prometheus"} 280
http_server_requests_seconds_count{application="slowshop",error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/actuator/threaddump"} 2
=== FIX: switch rate_limit off ===
fault rate_limit -> off (HTTP 200)
=== AFTER ===
       ✓ 'rate<0.01' rate=0.00%
       rate_limited
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200 or 429
       ✓ 429 carries Retry-After
       rate_limited...................: 0.00%  0 out of 3001
       http_req_duration..............: avg=1.28ms min=553.48µs med=1.25ms max=5.45ms p(90)=1.85ms p(95)=2.02ms
       http_req_failed................: 0.00%  0 out of 3001
       http_reqs......................: 3001   100.026593/s
   k6 exit code: 0
### rate_limit
Change: limiter off for the test client (it was a rule, not a bug)
Response times: all requests

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 100.0 | 0.9 | 2.0 | 0.00 | 0 |
| after | 100.0 | 1.3 | 2.0 | 0.00 | 0 |

p95: same. Throughput: same.


LAB_DONE  (write-up: results/WRITEUP.md)
```

### 01_n_plus_one with RATE 300 and p95<8 (`bash run_lab.sh 01_n_plus_one.js n_plus_one`)
```
SQL statistics reset
=== BEFORE: fault n_plus_one is ON ===
fault n_plus_one -> on (HTTP 200)
       dropped_iterations
       ✓ 'count<100' count=0
       ✗ 'p(95)<8' p(95)=13.55ms
       ✓ 'p(95)<8' p(95)=5.04ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ the page is full
       http_req_duration..............: avg=6.28ms min=2.07ms med=6.37ms max=68ms    p(90)=9.99ms  p(95)=11.56ms
       http_req_failed................: 0.00%  0 out of 9001
       http_reqs......................: 9001   299.966429/s
       dropped_iterations.............: 0      0/s
   time="2026-11-19T00:42:21Z" level=error msg="thresholds on metrics 'http_req_duration{size:100}' have been crossed"
   k6 exit code: 99
=== EVIDENCE (collected 20s into the run) ===
# SQL: statements by number of CALLS (dashboard: Database (Postgres) > Top statements by calls per second)
 calls  | total_ms | mean_ms |                                           query                                            
--------+----------+---------+--------------------------------------------------------------------------------------------
 316145 |     2542 |    0.01 | SELECT id, user_id, rating, text, created_at FROM reviews WHERE product_id = $1 ORDER BY i
   6024 |    12498 |    2.07 | SELECT count(*) FROM products WHERE 1=1
   6024 |     2285 |    0.38 | SELECT id, name, price, category, stock FROM products WHERE 1=1 ORDER BY id LIMIT $1 OFFSE
     12 |       12 |    0.99 | SELECT pg_database_size($1)
      6 |        0 |    0.01 | SELECT version()
(5 rows)

# Traces: requests with more than 50 database calls in ONE trace (TraceQL: {kind=client} | count() > 50). Open one in Grafana > Explore > Tempo
   trace 22ef94c4982b21adc6e99f3c42e81 GET /api/products 7 ms, outgoing calls in this one request: [102]
   trace 29df6a0918d1fbc97992aafd5b48a GET /api/products 5 ms, outgoing calls in this one request: [102]
   trace 9fe0a38f740f1b36964bd785aea3 GET /api/products 6 ms, outgoing calls in this one request: [102]
=== FIX: switch n_plus_one off ===
fault n_plus_one -> off (HTTP 200)
=== AFTER ===
       dropped_iterations
       ✓ 'count<100' count=0
       ✓ 'p(95)<8' p(95)=5.19ms
       ✓ 'p(95)<8' p(95)=4.08ms
       ✓ 'rate<0.01' rate=0.00%
       ✓ status is 200
       ✓ the page is full
       http_req_duration..............: avg=3.45ms min=1.99ms med=3.41ms max=11.38ms p(90)=4.47ms p(95)=4.88ms
       http_req_failed................: 0.00%  0 out of 9002
       http_reqs......................: 9002   300.013805/s
       dropped_iterations.............: 0      0/s
   k6 exit code: 0
### n_plus_one
Change: one JOIN instead of one reviews query per product row
Response times: size:100

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 300.0 | 8.3 | 13.6 | 0.00 | 0 |
| after | 300.0 | 3.9 | 5.2 | 0.00 | 0 |

p95: 2.6x better. Throughput: same.

```
