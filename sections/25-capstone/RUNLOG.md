# Section 25 RUNLOG (build box, 2026-11-18)

Target: the shared SlowShop on `localhost:8081` and the shared stack. **The box was shared** with nine other
agents (load average 3 to 9 during these runs); the capstone load is small (72 requests/second), so the numbers
were stable between the two full runs. Profiles run: `smoke`, `short` (60 s, twice per full run) and `spike` (3 min, once, output at the end).
VERIFY before recording: the `load` profile (5 min) is the same scenarios as `short` with a longer duration
(the model printout below shows them) but was NOT run for its full five minutes.

## Everything: `bash capstone/run_capstone.sh` (20:23 to 20:26 UTC, second full run)
```
######## 25.2 workload model (prints the arithmetic, sends no load)
profile=load growth=1.3
browse        constant-arrival-rate  rate=1170/1m duration=5m start=0s VUs=61..303
buy           constant-arrival-rate  rate=156/1m duration=5m start=0s VUs=10..49
report        constant-arrival-rate  rate=39/1m duration=5m start=0s VUs=4..20
requests/second at peak: 72.2

######## 25.3 + 25.4 smoke: does the script work
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'rate<0.01' rate=0.00%
    ✓ report is 200
    ✓ list has 20 products
    ✓ product is the one we clicked
    ✓ item is in the cart
    ✓ order has an id
    ✓ my orders lists something
    ✓ recommendations is a list
    http_reqs......................: 211   208.446499/s
smoke exit code: 0

######## 25.5 + 25.6 the faulty release, evidence, fixes, re-test
release sale-candidate is deployed
SQL statistics reset
== run 1: release sale-candidate ==
   FAILED: ✗ 'p(95)<50' p(95)=151.67ms
   FAILED: ✗ 'p(95)<150' p(95)=2.95s
   on: http_req_duration{name:GET /api/orders}
   on: http_req_duration{name:GET /api/products/:id/recommendations}
== evidence: recommendations ==
# actuator: outgoing calls to the supplier (dashboard: SlowShop service > Outgoing HTTP (supplier) p95)
http_client_requests_seconds_count{method="GET",status="200",uri="/supplier/recommendations/{id}"} 7695
http_client_requests_seconds_sum{method="GET",status="200",uri="/supplier/recommendations/{id}"} 11834.719875424
http_client_requests_seconds_count{method="PUT",status="200",uri="/admin/slow"} 10
http_client_requests_seconds_sum{method="PUT",status="200",uri="/admin/slow"} 0.080789193
http_client_requests_seconds_max{method="GET",status="200",uri="/supplier/recommendations/{id}"} 3.000551083
http_client_requests_seconds_max{method="PUT",status="200",uri="/admin/slow"} 6.08028E-4
# actuator: Tomcat threads busy (they all wait for the supplier)
tomcat_threads_busy_threads 1.0
tomcat_threads_config_max_threads 200.0
# Traces: the long span is the CLIENT call to supplier, not our code
   trace 6ba70a86f2828afd5b7a138c646b6b2 2993 ms GET /api/products/{id}/recommendations
   trace 71cf1c62b2b958b4ff0bdb4c90221d5 2981 ms GET /api/products/{id}/recommendations
   trace 6dbc653e288adc00fd582488a4639fe 2958 ms GET /api/products/{id}/recommendations
== evidence: my orders ==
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
               Rows Removed by Filter: 356981
 Planning Time: 0.194 ms
 Execution Time: 21.852 ms
(9 rows)

# SQL: sequential scans on orders since reset (dashboard: Database > Sequential scans per second, by table)
 relname | seq_scan | seq_tup_read | idx_scan
---------+----------+--------------+----------
 orders  |      159 |     56748789 |      159
(1 row)

== deploy the two fixes ==
fault slow_supplier -> off (HTTP 200)
fault missing_index -> off (HTTP 200)
== run 2: after the fixes ==
| request | SLO p95 ms | before p95 ms | after p95 ms | verdict |
|---|---|---|---|---|
| GET /api/products | 150 | 4.3 | 3.0 | meets SLO |
| GET /api/products/:id | 150 | 1.6 | 1.6 | meets SLO |
| GET /api/products/:id/recommendations | 150 | 2954.1 | 16.6 | fixed |
| POST /api/orders | 400 | 4.3 | 4.6 | meets SLO |
| GET /api/orders | 50 | 151.7 | 1.7 | fixed |
| GET /api/reports/top-products | 300 | 3.3 | 2.1 | meets SLO |

failed requests: before 0.00%, after 0.00% (limit 0.50%)
requests per second: before 68.8, after 71.8
dropped iterations before: 0
dropped iterations after: 0

######## 25.4 the gate on both runs (k6 exit codes are in the logs)
testid: capstone-before-202325   k6 exit code: 99
testid: capstone-after-202442   k6 exit code: 0

######## 25.7 pipeline steps, locally, smoke profile

Failed requests: 0% (limit 0.5%). Requests sent: 211.
::endgroup::
/home/ubuntu/k6c/a9/capstone/results/ci-report.md
/home/ubuntu/k6c/a9/capstone/results/ci-summary.json
gate exit code: 0  (0 = pass, 99 = a threshold failed)

######## 25.8 report (offline, recorded text + real numbers)
# SlowShop sale readiness: READY

| SLO | request | limit ms | measured ms | ok |
|---|---|---|---|---|
| S1 | GET /api/products | 150 | 3.0 | yes |
| S1 | GET /api/products/:id | 150 | 1.6 | yes |
| S1 | GET /api/products/:id/recommendations | 150 | 16.6 | yes |
| S2 | POST /api/orders | 400 | 4.6 | yes |
| S2 | GET /api/orders | 50 | 1.7 | yes |
| S3 | GET /api/reports/top-products | 300 | 2.1 | yes |

Failed requests: 0% (limit 0.5%). Requests sent: 4380.

## What we tested
We sent the traffic we expect in the busiest hour of the sale, including this year's growth: people browsing, people buying, and staff opening the sales report. In total the s

## What we found
Overall result: READY. Out of every hundred requests, 0 failed; the limit we agreed is 0.5. For browsing, 19 out of 20 product lists arrived within 3.0 milliseconds (limit 150

## What it means
The table above shows each promise next to what we measured. Where a line says NO, customers would notice the wait at the busiest hour, and that item must be fixed and measure

## Not tested
- A sale that lasts all day: this run was minutes, not hours, so slow memory growth would not show.
- Traffic above the plan, apart from the short push-notification spike profile.
- Payment and delivery partners: the test environment uses a stand-in for the supplier service.
- Real customer devices and networks: we measured the server, not the phone in the customer's hand.

---
Text source: recorded reply (hand-written for the course, no model was called). Numbers: the k6 summary file. Draft problems found: ["a number typed by the model: '19'"]
report exit code: 1
```

## 25.5 on its own: the full output of one `05_dashboards_run.sh short` (this is `capstone/results/before.log`, the faulty release)
```
  █ THRESHOLDS
    checks
    ✓ 'rate>0.995' rate=100.00%
    dropped_iterations
    ✓ 'count<13' count=0
    http_req_duration{name:GET /api/orders}
    ✗ 'p(95)<50' p(95)=151.67ms
    http_req_duration{name:GET /api/products}
    ✓ 'p(95)<150' p(95)=4.27ms
    http_req_duration{name:GET /api/products/:id}
    ✓ 'p(95)<150' p(95)=1.61ms
    http_req_duration{name:GET /api/products/:id/recommendations}
    ✗ 'p(95)<150' p(95)=2.95s
    http_req_duration{name:GET /api/reports/top-products}
    ✓ 'p(95)<300' p(95)=3.29ms
    ✓ 'p(99)<1500' p(99)=285.76ms
    http_req_duration{name:POST /api/orders}
    ✓ 'p(95)<400' p(95)=4.34ms
    http_req_failed
    ✓ 'rate<0.005' rate=0.00%
  █ TOTAL RESULTS
    checks_total.......: 4023    63.230185/s
    checks_succeeded...: 100.00% 4023 out of 4023
    checks_failed......: 0.00%   0 out of 4023
    ✓ report is 200
    ✓ list has 20 products
    ✓ product is the one we clicked
    ✓ item is in the cart
    ✓ order has an id
    ✓ my orders lists something
    ✓ recommendations is a list
    HTTP
    http_req_duration..................................: avg=677.03ms med=2.85ms   p(95)=2.83s    p(99)=2.96s    max=3s
      { expected_response:true }.......................: avg=677.03ms med=2.85ms   p(95)=2.83s    p(99)=2.96s    max=3s
      { name:GET /api/orders }.........................: avg=125.57ms med=132.57ms p(95)=151.67ms p(99)=162.21ms max=169.1ms
      { name:GET /api/products }.......................: avg=2.87ms   med=2.74ms   p(95)=4.27ms   p(99)=5.87ms   max=7.45ms
      { name:GET /api/products/:id }...................: avg=1ms      med=897.05µs p(95)=1.61ms   p(99)=3.68ms   max=4.62ms
      { name:GET /api/products/:id/recommendations }...: avg=2.5s     med=2.51s    p(95)=2.95s    p(99)=2.99s    max=3s
      { name:GET /api/reports/top-products }...........: avg=13.14ms  med=1.22ms   p(95)=3.29ms   p(99)=285.76ms max=457.75ms
      { name:POST /api/orders }........................: avg=2.7ms    med=2.44ms   p(95)=4.34ms   p(99)=4.81ms   max=5.01ms
    http_req_failed....................................: 0.00%  0 out of 4380
    http_reqs..........................................: 4380   68.841215/s
    EXECUTION
    dropped_iterations.................................: 0      0/s
    iteration_duration.................................: avg=2.16s    med=2.43s    p(95)=2.95s    p(99)=2.99s    max=3s
    iterations.........................................: 1367   21.485375/s
    vus................................................: 11     min=2         max=55
    vus_max............................................: 75     min=75        max=75
    NETWORK
    data_received......................................: 5.2 MB 81 kB/s
    data_sent..........................................: 546 kB 8.6 kB/s
time="2026-11-18T20:24:29Z" level=error msg="thresholds on metrics 'http_req_duration{name:GET /api/orders}, http_req_duration{name:GET /api/products/:id/recommendations}' hav
testid: capstone-before-202325   k6 exit code: 99
k6 test run   : http://localhost:3000/d/k6-test-run?var-testid=capstone-before-202325&from=1795033405000&to=1795033484000
SlowShop      : http://localhost:3000/d/slowshop-service?from=1795033405000&to=1795033484000
Postgres      : http://localhost:3000/d/database-postgres?from=1795033405000&to=1795033484000
Load generator: http://localhost:3000/d/load-generator-health?from=1795033405000&to=1795033484000
requests seen by Prometheus: 4380
```

## 25.7: the report file the local pipeline wrote (`capstone/results/ci-report.md`, smoke profile, AI_PROVIDER=fake)
```
# SlowShop sale readiness: NOT READY

| SLO | request | limit ms | measured ms | ok |
|---|---|---|---|---|
| S1 | GET /api/products | 150 | None | NO |
| S1 | GET /api/products/:id | 150 | None | NO |
| S1 | GET /api/products/:id/recommendations | 150 | None | NO |
| S2 | POST /api/orders | 400 | None | NO |
| S2 | GET /api/orders | 50 | None | NO |
| S3 | GET /api/reports/top-products | 300 | None | NO |

Failed requests: 0% (limit 0.5%). Requests sent: 211.

## What we tested
We sent the traffic we expect in the busiest hour of the sale, including this year's growth: people browsing, people buying, and staff opening the sales report. In total the s

## What we found
Overall result: NOT READY. Out of every hundred requests, 0 failed; the limit we agreed is 0.5. For browsing, 19 out of 20 product lists arrived within None milliseconds (limi

## What it means
The table above shows each promise next to what we measured. Where a line says NO, customers would notice the wait at the busiest hour, and that item must be fixed and measure

## Not tested
- A sale that lasts all day: this run was minutes, not hours, so slow memory growth would not show.
- Traffic above the plan, apart from the short push-notification spike profile.
- Payment and delivery partners: the test environment uses a stand-in for the supplier service.
- Real customer devices and networks: we measured the server, not the phone in the customer's hand.

---
Text source: recorded reply (hand-written for the course, no model was called). Numbers: the k6 summary file. Draft problems found: ["a number typed by the model: '19'"]
```
The workflow file `final/07_pipeline.yml` itself was parsed as YAML and its `run:` steps were executed by
`capstone/run_pipeline_local.sh`. It was NOT run on GitHub Actions (no repository/runner from the build box).
VERIFY on a real repository: `grafana/setup-k6-action@v1` with `k6-version: "2.4.0"`, the
`docker compose ... up --wait` step on a hosted runner (the SlowShop image build takes a few minutes), artifact upload.

## 25.8: checks of the report script
In the full-run block above the last step still ends with `report exit code: 1`: the recorded text contained the
phrase "19 out of 20" and the script's own rule "no digit typed by the model" rejected it
(`Draft problems found: ["a number typed by the model: '19'"]`). The phrase is now the one allowed exception, in
the prompt and in the check. Re-run after the fix, same summary file:
```
$ python3 sections/25-capstone/final/08_ai_report.py capstone/results/after.json > capstone/results/REPORT.md; echo "report exit code: $?"
report exit code: 0
$ tail -1 capstone/results/REPORT.md
Text source: recorded reply (hand-written for the course, no model was called). Numbers: the k6 summary file. Draft problems found: none
```

Negative test (a recorded reply with a typed number and an invented placeholder):
```
$ sed "s/In total the shop answered/In total, 5000 customers and {made_up_value} baskets; the shop answered/" capstone/recorded/report_capstone.json > /tmp/a9neg/r.json   # then used as the recorded reply
$ python3 sections/25-capstone/final/08_ai_report.py capstone/results/after.json | tail -1 ; echo "exit=$?"
Text source: recorded reply (hand-written for the course, no model was called). Numbers: the k6 summary file. Draft problems found: ['unknown value {made_up_value}', "a number typed by the model: '5000'"]
exit=1
```
`--live` (a real model through `ai/analysis/llm.py`) was NOT run: no API key is allowed on the box. VERIFY with
your own key before recording the "live" variant.

## What changed between the first and the second full run
- First run: only ONE threshold failed on the faulty release. With the missing index, "my orders" had p95 115 ms,
  under the 150 ms the brief first allowed. The brief and `slos.json` now ask for 50 ms on `GET /api/orders`
  (healthy: under 2 ms); the second run fails on both planted faults (151.7 ms and 2.95 s) and the table says
  "fixed" twice.
- The evidence excerpt for "my orders" was cut one line too early (`head -22`); it is `head -26` now.

## The spike profile, once, on the fixed release: `bash final/05_dashboards_run.sh spike` (20:30 UTC)
```
    ✓ 'rate>0.995' rate=100.00%
    ✓ 'count<64' count=0
    ✓ 'p(95)<50' p(95)=2.06ms
    ✓ 'p(95)<150' p(95)=5.02ms
    ✓ 'p(95)<150' p(95)=1.93ms
    ✓ 'p(95)<150' p(95)=16.96ms
    ✓ 'p(95)<300' p(95)=4.98ms
    ✓ 'p(99)<1500' p(99)=383.39ms
    ✓ 'p(95)<400' p(95)=5.27ms
    ✓ 'rate<0.02' rate=0.00%
      {scenario:browse}
      ✓ 'rate<0.02' rate=0.00%
      { scenario:browse }..............................: 0.00%  0 out of 10533
    http_reqs..........................................: 19749  109.112179/s
    dropped_iterations.................................: 0      0/s
testid: capstone-spike-20261118-203029   k6 exit code: 0
requests seen by Prometheus: 19749
```
Limit of the reference solution, to say on camera: S6 has two halves. "Errors under 2 percent during the spike" is
gated. "p95 back inside S1 within 60 s after the spike" is NOT a threshold here (k6 thresholds cannot express
"after time T"); the solution keeps the normal S1 thresholds on the whole run, which is stricter but not the same
thing. The honest way to show the recovery time is the "p95 by scenario" panel of the k6 test run dashboard for
this testid, or one scenario per phase as in lesson 22.7. At 58 browse sessions/second SlowShop did not notice
the spike at all, so there was no recovery to measure.

## Lane 10 box re-runs (i-0xxxxxxxxxxxxxxxx, 8 vCPU, 200,000 seeded orders), 2026-11-19

First full run with S2 "my orders" at 50 ms: the missing index made it only 40.1 ms on this box (fewer orders than the build box after its runs), so only ONE threshold failed and the table said "meets SLO" for my orders. The SLO is now **25 ms** (`capstone/slos.json`, `BRIEF.md`; healthy is about 2 ms). Second full run, `bash capstone/run_capstone.sh`:
```

######## workload model (prints the arithmetic, sends no load)
profile=load growth=1.3
browse        constant-arrival-rate  rate=1170/1m duration=5m start=0s VUs=61..303
buy           constant-arrival-rate  rate=156/1m duration=5m start=0s VUs=10..49
report        constant-arrival-rate  rate=39/1m duration=5m start=0s VUs=4..20
requests/second at peak: 72.2

######## smoke: does the script work
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'rate<0.01' rate=0.00%
    ✓ report is 200
    ✓ list has 20 products
    ✓ product is the one we clicked
    ✓ item is in the cart
    ✓ order has an id
    ✓ my orders lists something
    ✓ recommendations is a list
    http_reqs......................: 211   182.746935/s
smoke exit code: 0

######## the faulty release, evidence, fixes, re-test
release sale-candidate is deployed
SQL statistics reset
== run 1: release sale-candidate ==
   FAILED: ✗ 'p(95)<25' p(95)=34.54ms
   FAILED: ✗ 'p(95)<150' p(95)=2.94s
   on: http_req_duration{name:GET /api/orders}
   on: http_req_duration{name:GET /api/products/:id/recommendations}
== evidence: recommendations ==
# actuator: outgoing calls to the supplier (dashboard: SlowShop service > Outgoing HTTP (supplier) p95)
http_client_requests_seconds_count{method="GET",status="200",uri="/supplier/recommendations/{id}"} 4719
http_client_requests_seconds_sum{method="GET",status="200",uri="/supplier/recommendations/{id}"} 7378.373643481
http_client_requests_seconds_count{method="PUT",status="200",uri="/admin/slow"} 6
http_client_requests_seconds_sum{method="PUT",status="200",uri="/admin/slow"} 0.1223902
http_client_requests_seconds_max{method="GET",status="200",uri="/supplier/recommendations/{id}"} 3.001760665
http_client_requests_seconds_max{method="PUT",status="200",uri="/admin/slow"} 8.5689E-4
# actuator: Tomcat threads busy (they all wait for the supplier)
tomcat_threads_busy_threads 1.0
tomcat_threads_config_max_threads 200.0
# Traces: the long span is the CLIENT call to supplier, not our code
   trace 1d57f55e0155b2b5f40edc95f933b536 2894 ms GET /api/products/{id}/recommendations
   trace 2ede054298f395e48ea04829b36ae2fb 2853 ms GET /api/products/{id}/recommendations
   trace 166d8ec292919781ec70054f7e513350 2777 ms GET /api/products/{id}/recommendations
== evidence: my orders ==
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
               Rows Removed by Filter: 202352
 Planning Time: 0.276 ms
 Execution Time: 17.086 ms
(9 rows)

# SQL: sequential scans on orders since reset (dashboard: Database > Sequential scans per second, by table)
 relname | seq_scan | seq_tup_read | idx_scan 
---------+----------+--------------+----------
 orders  |      316 |     63920559 |        2
(1 row)

== deploy the two fixes ==
fault slow_supplier -> off (HTTP 200)
fault missing_index -> off (HTTP 200)
== run 2: after the fixes ==
| request | SLO p95 ms | before p95 ms | after p95 ms | verdict |
|---|---|---|---|---|
| GET /api/products | 150 | 5.8 | 6.1 | meets SLO |
| GET /api/products/:id | 150 | 2.1 | 2.1 | meets SLO |
| GET /api/products/:id/recommendations | 150 | 2948.4 | 17.6 | fixed |
| POST /api/orders | 400 | 5.3 | 5.3 | meets SLO |
| GET /api/orders | 25 | 34.5 | 2.0 | fixed |
| GET /api/reports/top-products | 300 | 2.4 | 2.2 | meets SLO |

failed requests: before 0.00%, after 0.00% (limit 0.50%)
requests per second: before 68.4, after 71.7
dropped iterations before: 0
dropped iterations after: 0

######## the gate on both runs (k6 exit codes are in the logs)
testid: capstone-before-005618   k6 exit code: 99
testid: capstone-after-005735   k6 exit code: 0

######## pipeline steps, locally, smoke profile

Failed requests: 0% (limit 0.5%). Requests sent: 211.
::endgroup::
/home/ubuntu/k6c/pilot/repo/capstone/results/ci-report.md
/home/ubuntu/k6c/pilot/repo/capstone/results/ci-summary.json
gate exit code: 0  (0 = pass, 99 = a threshold failed)

######## report (offline, recorded text + real numbers)
# SlowShop sale readiness: READY

| SLO | request | limit ms | measured ms | ok |
|---|---|---|---|---|
| S1 | GET /api/products | 150 | 6.1 | yes |
| S1 | GET /api/products/:id | 150 | 2.1 | yes |
| S1 | GET /api/products/:id/recommendations | 150 | 17.6 | yes |
| S2 | POST /api/orders | 400 | 5.3 | yes |
| S2 | GET /api/orders | 25 | 2.0 | yes |
| S3 | GET /api/reports/top-products | 300 | 2.2 | yes |

Failed requests: 0% (limit 0.5%). Requests sent: 4381.

## What we tested
We sent the traffic we expect in the busiest hour of the sale, including this year's growth: people browsing, people buying, and staff opening the sales report. In total 

## What we found
Overall result: READY. Out of every hundred requests, 0 failed; the limit we agreed is 0.5. For browsing, 19 out of 20 product lists arrived within 6.1 milliseconds (limi

## What it means
The table above shows each promise next to what we measured. Where a line says NO, customers would notice the wait at the busiest hour, and that item must be fixed and me

## Not tested
- A sale that lasts all day: this run was minutes, not hours, so slow memory growth would not show.
- Traffic above the plan, apart from the short push-notification spike profile.
- Payment and delivery partners: the test environment uses a stand-in for the supplier service.
- Real customer devices and networks: we measured the server, not the phone in the customer's hand.

---
Text source: recorded reply (hand-written for the course, no model was called). Numbers: the k6 summary file. Draft problems found: none
report exit code: 0
```
