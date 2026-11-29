# SlowShop faults: measured effect and where to look

Every number below was measured, not estimated.

- When: 2026-11-18, on the course build box (16 vCPU, shared with other work, so absolute numbers move a
  little from run to run; the off/on pairs were taken back to back).
- Target: a private SlowShop instance, default settings (app container limited to 4 CPUs, 512 MB heap,
  pool of 20), telemetry agents off.
- Load: k6 v2.4.0, `perf/fault_probe.js`, 20 virtual users for 20 seconds, first with the fault off and then
  with it on. Raw output: `perf/results.log`. Repeat it with `./perf/measure_faults.sh`.

Do not run `measure_faults.sh` against an instance other people are using. It switches every fault on for
20 seconds, and one of them (`memory_leak`) ends with a restart of the app.

## Summary

| Fault | Workload (20 VUs) | Off | On | Change |
|---|---|---|---|---|
| `n_plus_one` | `GET /api/products?size=50`, no think time | p95 15.5 ms, 3001 req/s | p95 34.6 ms, 1382 req/s | p95 x2.2, throughput halved |
| `missing_index` | `GET /api/orders?page=1`, no think time | p95 2.4 ms, 14397 req/s | p95 109.5 ms, 332 req/s | p95 x45, throughput /43 |
| `small_pool` | 70 % product list + 30 % fresh report | product list p95 6.9 ms, 101 req/s | product list p95 891.7 ms, 50 req/s | cheap requests wait behind slow ones |
| `thread_starve` | `GET /api/products/{id}`, no think time | p95 2.1 ms, 16632 req/s | p95 1002 ms, 20.8 req/s | flat 1 s, exactly 20 req/s |
| `memory_leak` | `GET /api/products`, no think time | p95 4.3 ms, 0 % errors | 57.9 % errors, app restarted once | heap fills in about 5 s, JVM exits, about 10 s outage |
| `slow_supplier` | `GET /api/products/{id}/recommendations` | p95 15.8 ms, 1811 req/s | p95 2947 ms, 8.2 req/s | every request takes 2-3 s |
| `cache_stampede` | `GET /api/reports/top-products?days=30`, 5 req/s per VU | p95 3.2 ms | p95 137.9 ms | p95 x43, median unchanged |
| `lock_contention` | add to cart + `POST /api/orders`, no think time | checkout p95 7 ms, 6367 req/s | checkout p95 1478 ms, 50 req/s | 25 checkouts per second, no more |
| `rate_limit` | `GET /api/products/{id}`, about 196 req/s | 0 % errors | 73.4 % errors (429) | only 50 req/s get through |

Raw k6 rows (`avg/med/p95/p99/max` in ms):

```
n_plus_one      off  rps 3001.1   avg 6.5    med 5.2     p95 15.5    p99 25.1    max 88.3    errors 0 %
n_plus_one      on   rps 1381.8   avg 14.3   med 10.6    p95 34.6    p99 49.1    max 340.7   errors 0 %
missing_index   off  rps 14396.6  avg 1.3    med 1.2     p95 2.4     p99 3.5     max 35.6    errors 0 %
missing_index   on   rps 331.8    avg 59.8   med 53.8    p95 109.5   p99 144.1   max 217.2   errors 0 %
small_pool      off  rps 100.9    avg 194.8  med 4.6     p95 930.5   p99 1281.4  max 2056.5  errors 0 %   products p95 6.9    report p95 1193.2
small_pool      on   rps 49.6     avg 395.5  med 335.8   p95 972.8   p99 1322.6  max 2179.7  errors 0 %   products p95 891.7  report p95 1080.1
thread_starve   off  rps 16632.3  avg 1.1    med 1.0     p95 2.1     p99 3.2     max 39.7    errors 0 %
thread_starve   on   rps 20.8     avg 935.1  med 1000.9  p95 1002.1  p99 1002.8  max 1004.0  errors 0 %
memory_leak     off  rps 7257.8   avg 2.7    med 2.5     p95 4.3     p99 5.6     max 18.5    errors 0 %
memory_leak     on   rps 8320.4   avg 2.0    med 0.7     p95 5.3     p99 12.6    max 212.6   errors 57.86 %  (uptime after the run: 13 s, restart count 1)
slow_supplier   off  rps 1811.4   avg 10.9   med 10.8    p95 15.8    p99 16.2    max 47.8    errors 0 %
slow_supplier   on   rps 8.2      avg 2250.2 med 2502.6  p95 2946.9  p99 2982.8  max 2984.2  errors 0 %
cache_stampede  off  rps 97.4     avg 5.5    med 1.6     p95 3.2     p99 152.7   max 382.2   errors 0 %
cache_stampede  on   rps 93.6     avg 13.6   med 0.7     p95 137.9   p99 186.3   max 261.5   errors 0 %
lock_contention off  rps 6366.9   avg 3.0    med 2.6     p95 6.2     p99 13.4    max 89.7    errors 0 %   checkout p95 7.0
lock_contention on   rps 50.0     avg 390.5  med 5.7     p95 1394.3  p99 1538.3  max 1562.0  errors 0 %   checkout p95 1478.3
rate_limit      off  rps 196.3    avg 1.3    med 1.2     p95 2.3     p99 4.8     max 14.0    errors 0 %
rate_limit      on   rps 195.2    avg 1.7    med 1.2     p95 4.3     p99 6.6     max 20.3    errors 73.35 % (2890 requests got 429)
```

## Where a student sees each fault

Metric names are the ones on `http://localhost:8081/actuator/prometheus`. Span names are what the
OpenTelemetry Java agent produces. Profiles are in Pyroscope under the service `slowshop`.

What was checked by running it: every k6 number, every metric name, the pool size and pending count, the
restart count and log line, the healthy `EXPLAIN` plan, the `X-Cache` header, the 429 answer, and one trace
that crosses `slowshop` and `supplier`. What follows from the code but was not looked at on a screen yet:
the exact frames in thread dumps and Pyroscope, and the span count per trace for `n_plus_one`. Check those
on the dashboards before recording.

### n_plus_one

- **k6:** the product list gets about twice as slow and throughput halves. The effect grows with `size`.
- **Traces:** one `GET /api/products` trace has 2 database spans when healthy and 52 with the fault
  (`size=50`): one `SELECT slowshop.products` and then a row of identical `SELECT slowshop.reviews` spans.
  This is the clearest view of the fault.
- **Database:** in `pg_stat_statements`, the query `SELECT ... FROM reviews WHERE product_id = $1` has about
  50 times more `calls` than the product page query. Each call is fast; the count is the problem.
- **Metrics:** `hikaricp_connections_usage_seconds_count` (connections borrowed) climbs about 25 times
  faster for the same request rate.
- **Fix in the code:** `ProductRepository.pageWithRatings`, one query with a lateral join.

### missing_index

- **k6:** `GET /api/orders` goes from about 2 ms to about 100 ms at p95, and throughput falls from thousands
  per second to a few hundred. Nothing else slows down much.
- **Database:** `\d orders` in psql no longer lists `idx_orders_user_id`.
  `EXPLAIN ANALYZE SELECT count(*) FROM orders WHERE user_id = 7;` shows `Seq Scan on orders` instead of
  `Index Only Scan using idx_orders_user_id`. `pg_stat_user_tables.seq_scan` for `orders` climbs fast, and
  `pg_stat_statements` shows a high `mean_exec_time` for the two `orders WHERE user_id = $1` queries.
- **Host metrics:** the Postgres container uses several cores while the app is almost idle.
- **Traces:** the two `SELECT slowshop.orders` spans take nearly all of the request time.
- **Fix:** `CREATE INDEX idx_orders_user_id ON orders (user_id)`, which is what switching the fault off does.

### small_pool

- **k6:** on a mixed workload the cheap requests suffer. The product list p95 went from 6.9 ms to 892 ms,
  while the slow report barely changed. With only fast requests you see little, because 3 connections can
  serve thousands of 1 ms queries per second. That is the lesson: a pool is too small for the *slow*
  queries, and the fast ones pay.
- **Metrics:** `hikaricp_connections_max` drops from 20 to 3, `hikaricp_connections_active` sits at 3,
  `hikaricp_connections_pending` is above zero for the whole test (15 was read during a run), and
  `hikaricp_connections_acquire_seconds` grows. If a request waits more than 3 seconds for a connection it
  fails with HTTP 503 `database connection not available` and `hikaricp_connections_timeout_total` goes up.
- **Traces:** a slow product list trace has a long gap before its first `SELECT` span. The time is spent
  waiting for a connection, not in the database.
- **Database:** nothing looks wrong. Queries are as fast as before. `pg_stat_activity` shows only 3 app
  connections.
- **Fix:** size the pool for the slow queries, or make them fast, or give them their own pool.

### thread_starve

- **k6:** a flat line. Every request takes 1.0 s and throughput is exactly 20 requests per second, whatever
  the number of virtual users (2 worker threads x 10 tasks per second). More users only make the queue longer.
- **Host metrics:** CPU of the app is close to zero. High latency with an idle CPU means something is waiting.
- **Metrics:** `tomcat_threads_busy_threads` equals the number of virtual users,
  `jvm_threads_states_threads{state="waiting"}` rises with it.
- **Thread dump:** `curl localhost:8081/actuator/threaddump`. The `http-nio-8081-exec-*` threads are parked
  in `FutureTask.get` called from `ProductController.get`, and two threads named `pricing-worker-1` and
  `pricing-worker-2` are in `Thread.sleep`.
- **Profiles:** the CPU profile is nearly empty. A wall-clock view or the thread dump is what shows it.
- **Traces:** the server span is 1 s long and its database spans are a few milliseconds at the very end.
- **Fix:** do not block request threads on a tiny executor; size the pool for the work or remove the hop.

### memory_leak

- **k6:** nothing at first. Response times stay normal while the heap fills. That is why a short load test
  does not find a leak and a soak test does. When the heap is full the JVM exits, Docker starts it again,
  and k6 sees connection errors for about 10 seconds. At 20 users with no think time (about 7,000 requests
  per second, 16 KB each) the heap is full after about 5 seconds. With 1 second of think time it takes
  several minutes, which is the pace you want for a lesson. Tune it with `LEAK_BYTES`.
- **Metrics:** `jvm_memory_used_bytes{area="heap"}` climbs and the low points after each garbage collection
  get higher every time (a rising saw). `slowshop_leak_bytes` shows the leaked bytes directly.
  `jvm_gc_pause_seconds_count` speeds up. After the crash `process_uptime_seconds` falls back to zero.
- **Logs:** `Terminating due to java.lang.OutOfMemoryError: Java heap space`, then a normal start-up.
  `docker inspect slowshop-app-1 --format '{{.RestartCount}}'` goes up by one.
- **Profiles and heap:** the allocation profile in Pyroscope points at `LeakFilter.doFilterInternal`.
  A heap dump (`/actuator/heapdump`, taken before it dies) is dominated by `byte[]` held by
  `LeakFilter.AUDIT_LOG`.
- **After the restart** every fault is off, so the app is healthy again by itself.
- **Fix:** bound the list, or do not keep per-request data in a static field.
- **Safe mode:** `LEAK_CAP_PERCENT=80` stops the leak at 80 % of the heap. The app then never dies. In a
  measurement with the cap at 86 % the heap went from 133 MB to 486 MB and p95 did not change at all.

### slow_supplier

- **k6:** recommendations go from about 11 ms to 2-3 s. Throughput falls to (users / 2.5 s).
  Other endpoints stay fast at this load, because Tomcat still has free threads (200). With more than 200
  users on this endpoint everything else would stop too.
- **Traces:** the best view. The `GET /api/products/{id}/recommendations` trace contains a client `GET` span
  of 2-3 s and, inside it, the `supplier` service span `GET /supplier/recommendations/` of the same length.
  The time is clearly in the other service.
- **Metrics:** `tomcat_threads_busy_threads` rises to the number of waiting users.
  `http_server_requests_seconds` for that `uri` moves to the 2-3 s buckets.
- **Thread dump:** request threads are in `SocketInputStream.read` under `SupplierClient.recommendedIds`.
- **Supplier:** `curl localhost:8082/admin/slow` answers `{"enabled":true,...}`. The response header
  `X-Supplier-Delay-Ms` tells the delay of each call.
- **Fix:** already in the code for the healthy path. A read timeout (800 ms) and a fallback to local data
  (`ProductRepository.sameCategory`). The fault removes the timeout.

### cache_stampede

- **k6:** the median does not move (0.7 ms, a cache hit) but p95 goes from 3 ms to 138 ms. In a time series
  you see a spike every second. Compare median and p95: a healthy median with a bad tail is the signature.
- **Response header:** `X-Cache: MISS` appears in bursts instead of once a minute.
- **Metrics:** `slowshop_report_cache_total{result="miss"}` grows by many per second instead of one per
  minute.
- **Database:** `SELECT count(*), left(query, 60) FROM pg_stat_activity WHERE state = 'active' GROUP BY 2;`
  shows several copies of the same report query running at the same moment. `pg_stat_statements` shows
  thousands of `calls` for a query that should run once a minute.
- **Traces:** many traces at the same second each contain the full report `SELECT` span.
- **Fix:** the healthy path in `ReportService`: a lock per cache key, so one request recomputes and the
  others wait for its result. A longer TTL alone only makes the stampede rarer.

### lock_contention

- **k6:** checkout p95 goes from 7 ms to about 1.5 s. Total throughput is pinned at 50 requests per second
  (25 checkouts, each holding the lock 40 ms), and it does not rise when you add users.
- **Host metrics:** CPU is low again, as with `thread_starve`.
- **Metrics:** `jvm_threads_states_threads{state="blocked"}` goes from 0 to about the number of users.
  `hikaricp_connections_active` is high too, because each waiting checkout already holds a connection.
- **Thread dump:** many `http-nio-8081-exec-*` threads are `BLOCKED` on the same monitor in
  `StockService.reserve`, and one thread owns it.
- **Profiles:** the lock (contention) profile in Pyroscope points at `StockService.reserve`.
- **Traces:** a checkout trace has a long gap between the product `SELECT` and the `UPDATE products` span.
- **Fix:** no JVM lock. The `UPDATE ... WHERE stock >= ?` statement already locks just the rows it touches.

### rate_limit

- **k6:** `http_req_failed` jumps to the share of traffic above 50 requests per second (73 % at 196 req/s).
  Response times look *better*, because a 429 is cheap. This is the lesson: check status codes, do not trust
  latency alone, and tag or exclude expected 429s on purpose.
- **Responses:** status 429, header `Retry-After: 1`, body `{"status":429,"error":"rate limit exceeded: ..."}`.
- **Metrics:** `slowshop_rate_limited_total` counts the rejections.
  `http_server_requests_seconds_count{status="200"}` stays near 50 per second.
- **Note:** the limit is one counter for the whole API, not per user or per address. Requests from anyone
  else using the same instance count too.
- **Fix:** it is not a bug. The test has to respect the limit (constant arrival rate below it, or back off
  on 429), or the limit has to be raised for the test.
