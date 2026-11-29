# Section 17: The mystery fault

A hands-on task for this section: the mystery fault. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

Somebody "deployed" a change to SlowShop. You do not know which one.

```
bash assignments/mystery.sh plant      # switches ONE of the nine faults on, without telling you

```

### Your task

- Run the probe, a 60 second mixed workload that touches every endpoint:
   `k6 run assignments/mixed_probe.js` (from `sections/16-bottleneck-lab`).
- From the k6 summary alone, say which REQUEST NAME is affected and how (slow, errors, spikes, 429).
- Follow the evidence trail from the matching lesson until you can name the fault. You may use Grafana,
   `bash evidence.sh <fault>`, psql and the actuator. You may NOT call `GET /admin/faults`.
- Write four lines: symptom, evidence, cause, fix.
- Check yourself: `bash assignments/mystery.sh reveal`, then `bash assignments/mystery.sh fix` and run the
   probe again to get your "after" numbers.

### Done when

- you named the fault before you revealed it,
- your four lines contain at least one number from k6 and one from the server side,
- the probe passes all thresholds after the fix.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/16-bottleneck-lab/assignments/` (brief.md, mixed_probe.js, mystery.sh, solution.md).

## Assignment 17: solution guide

The fault is random, so there is no single answer. Use this table to go from the failed threshold
in `mixed_probe.js` to the fault, then confirm with the evidence from the matching lesson.

| What fails in the probe 
| Next look 
| Fault 
| Lesson 
|

|---|---|

| `GET /api/products` slower (about 2x), nothing else 
| Database > Top statements by calls: the reviews query has about 50 calls per list request 
| n_plus_one 
| 16.1 
|

| `GET /api/orders` very slow; later everything slows, 503s appear 
| `bash evidence.sh missing_index`: Seq Scan on orders; Postgres container CPU high 
| missing_index 
| 16.2 
|

| The cheap endpoints get slow, uncached report is slow as always, some 503 
| SlowShop service > HikariCP: active = max = 3, pending > 0 
| small_pool 
| 16.3 
|

| `GET /api/products/:id` only: seconds, timeouts, dropped iterations; CPU idle 
| thread dump: 2 threads in `ProductController.lambda` sleeping, the rest in `ProductController.get` 
| thread_starve 
| 16.4 
|

| `GET /api/products/:id/recommendations` only: 2 to 3 s 
| Outgoing HTTP (supplier) p95; trace with a long CLIENT span 
| slow_supplier 
| 16.6 
|

| `GET /api/reports/top-products`: tiny median, huge p95/p99 
| `slowshop_report_cache_total{result="miss"}` rising in bursts every 3 s 
| cache_stampede 
| 16.7 
|

| `POST /api/orders` only: slow, dropped iterations in `checkout`; add-to-cart stays fast 
| Threads by state: BLOCKED; thread dump "waiting to lock" in StockService 
| lock_contention 
| 16.8 
|

| `checks{check:not rate limited}` fails on EVERY name, responses are fast 
| response status 429, header Retry-After, `slowshop_rate_limited_total` 
| rate_limit 
| 16.9 
|

Two traps the probe is built to show:

- **A fault does not stay in its own row.** With `missing_index` the database is so busy that other
  requests slow down too, and with `small_pool` the victim is not the request that causes the problem.
  Start from the request that got worse FIRST and MOST.
- **A rate limiter makes the averages better.** Refused requests are fast. If you only look at
  `http_req_duration` you will report an improvement.

Example of the four lines (for `lock_contention`, numbers from the build box, lock contention run):

```
symptom : POST /api/orders p95 2.5 s at 35 checkouts/s, 227 dropped iterations; POST /api/cart/items stays at 2 ms
evidence: JVM threads BLOCKED > 0 during the run, thread dump shows request threads waiting to lock in StockService
cause   : one synchronized block held about 40 ms per checkout -> at most 25 checkouts/s for the whole JVM
fix     : remove the global lock (row-level update in the database) -> p95 4.6 ms at the same rate, 0 dropped

```
