# Section 29 run log

Real commands and the real tail of their output on lane 12's box (k6 v2.4.0, Node v20.20.2, 2026-11-20).
Commands run in `final/` (the recordings run the same commands in `start/` after `stage.sh`). SlowShop on :8081, QuickPizza on :3333.
Progress lines removed; nothing else edited. Fault runs: `curl -X PUT localhost:8081/admin/faults/thread_starve -d '{"enabled":true}'` before, `false` after.

## npm test

```text
# Subtest: logs in once, then reuses the badge until it is invalidated
# Subtest: a failed login is counted, waits a second, and never shows the password
# Subtest: a 401 throws the badge away but never replays the request
# Subtest: a typo, a bad number or an unknown host stop the run before any request
# Subtest: production allows only an explicitly enabled smoke run
# Subtest: ten journeys a second become seven browse and three checkout
# Subtest: every profile builds, and soak measures for two hours
# Subtest: smoke has evidence gates but no tail-latency gate
# Subtest: shared data goes round on purpose; exclusive data stops loudly
# Subtest: each machine can get its own slice of the users
# Subtest: generated keys differ across machines and scenarios
# Subtest: the text parser skips comments and blank lines
# Subtest: no evidence is not a pass
# Subtest: a journey that started but never finished is reported
# Subtest: a switched-off gate is reported as missing evidence
# Subtest: checkout adds, orders, and reads back the same order
# Subtest: an empty cart (400) fails the order contract
# Subtest: status 200 with the wrong product inside still fails
# Subtest: a product list from the wrong category fails
# tests 19
# suites 0
# pass 19
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 281.809977
```

## npm run profiles

```text
ok   slowshop   smoke  35s, up to 2 VUs
ok   slowshop   load   55s, up to 40 VUs
ok   slowshop   stress 2m5s, up to 40 VUs
ok   slowshop   spike  1m7s, up to 40 VUs
ok   slowshop   soak   2h0m25s, up to 40 VUs
ok   quickpizza smoke  35s, up to 2 VUs
ok   quickpizza load   55s, up to 40 VUs
ok   quickpizza stress 2m5s, up to 40 VUs
ok   quickpizza spike  1m7s, up to 40 VUs
ok   quickpizza soak   2h0m25s, up to 40 VUs
```

## smoke

```text
     ✓ { phase:measure,endpoint:add_to_cart }.....: 4       93.62915/s
     ✓ { phase:measure,endpoint:create_order }....: 4       93.62915/s
     ✓ { phase:measure,endpoint:get_order }.......: 4       93.62915/s
     ✓ { phase:measure,endpoint:get_product }.....: 4       93.62915/s
     ✓ { phase:measure,endpoint:list_products }...: 4       93.62915/s
     ✓ { phase:measure,journey:browse }...........: 4       93.62915/s
     ✓ { phase:measure,journey:checkout }.........: 4       93.62915/s
     ✓ { phase:measure,journey:browse }...........: 0.00%   ✓ 0          ✗ 4 
     ✓ { phase:measure,journey:checkout }.........: 0.00%   ✓ 0          ✗ 4 
     ✓ { phase:measure,journey:browse }...........: 4       93.62915/s
     ✓ { phase:measure,journey:checkout }.........: 4       93.62915/s
Threshold failures: 0
GATE PASSED  slowshop-smoke-20261120230907-275c95
```

## load RATE=10

```text
     auth_attempts................................: 34      0.755243/s
     ✓ { phase:measure,kind:api }.................: 0.00%   ✓ 0         ✗ 695 
     http_reqs....................................: 867     19.258701/s
     ✓ { phase:measure,journey:browse }...........: 211     4.68695/s
     ✓ { phase:measure,journey:checkout }.........: 91      2.021386/s
     journey_duration.............................: avg=8.8ms   med=6ms     p(95)=21ms    p(99)=23ms     max=24ms     count=361
     ✓ { phase:measure,journey:browse }...........: avg=5.87ms  med=6ms     p(95)=7ms     p(99)=8ms      max=10ms     count=211
     ✓ { phase:measure,journey:checkout }.........: avg=13.96ms med=13ms    p(95)=21.5ms  p(99)=23ms     max=23ms     count=91 
     ✓ { phase:measure,journey:browse }...........: 0.00%   ✓ 0         ✗ 211 
     ✓ { phase:measure,journey:checkout }.........: 0.00%   ✓ 0         ✗ 91  
     ✓ { phase:measure,journey:browse }...........: 211     4.68695/s
     ✓ { phase:measure,journey:checkout }.........: 91      2.021386/s
GATE PASSED  slowshop-load-20261120223054-8715bc
```

## load RATE=30 healthy

```text
     ✓ { phase:measure,endpoint:get_product }.....: avg=1.29ms  med=1.27ms  p(95)=2.04ms  p(99)=2.21ms   max=4.88ms   count=630 
     ✓ { phase:measure,endpoint:get_product }.....: 630     13.998944/s
     ✓ { phase:measure,journey:browse }...........: 630     13.998944/s
     ✓ { phase:measure,journey:browse }...........: avg=4.69ms  med=5ms     p(95)=6ms     p(99)=7ms      max=10ms     count=630 
     ✓ { phase:measure,journey:browse }...........: 0.00%   ✓ 0         ✗ 630 
     ✓ { phase:measure,journey:browse }...........: 630     13.998944/s
GATE PASSED  slowshop-load-20261120224534-b1d41c
```

## load RATE=30 thread_starve

```text
     checks.......................................: 100.00% ✓ 1047      ✗ 0   
     ✓ { phase:measure }..........................: 100.00% ✓ 889       ✗ 0   
     ✗ { phase:measure,endpoint:get_product }.....: avg=721.6ms  med=856.48ms p(95)=992.21ms p(99)=996.65ms max=997.84ms count=618 
     http_req_failed..............................: 0.00%   ✓ 0         ✗ 2452
     ✓ { phase:measure,kind:api }.................: 0.00%   ✓ 0         ✗ 2049
     ✗ { phase:measure,journey:browse }...........: avg=724.93ms med=859ms    p(95)=995.15ms p(99)=999ms    max=1s       count=618 
     journey_failed...............................: 0.00%   ✓ 0         ✗ 1047
     ✓ { phase:measure,journey:browse }...........: 0.00%   ✓ 0         ✗ 618
```

## load RATE=10 thread_starve

```text
     checks.......................................: 100.00% ✓ 361       ✗ 0   
     ✓ { phase:measure }..........................: 100.00% ✓ 302       ✗ 0   
     ✗ { phase:measure,endpoint:get_product }.....: avg=102.55ms med=102.56ms p(95)=103.23ms p(99)=103.39ms max=105.76ms count=211
     http_req_failed..............................: 0.00%   ✓ 0         ✗ 860 
     ✓ { phase:measure,kind:api }.................: 0.00%   ✓ 0         ✗ 695 
     journey_failed...............................: 0.00%   ✓ 0         ✗ 361 
     ✓ { phase:measure,journey:browse }...........: 0.00%   ✓ 0         ✗ 211 
     ✓ { phase:measure,journey:checkout }.........: 0.00%   ✓ 0         ✗ 91  
Threshold failures: 1
GATE FAILED  slowshop-load-20261120223227-f23e44
```

## 3 users RATE=80

```text
     ✗ journey business contract
      ↳  74% — ✓ 2094 / ✗ 717
     checks.......................................: 74.49% ✓ 2094      ✗ 717 
     ✗ { phase:measure }..........................: 74.47% ✓ 1789      ✗ 613 
     data_exhausted...............................: 717    15.930059/s
     ✗ { phase:measure }..........................: 613    13.619423/s
     http_req_failed..............................: 0.00%  ✓ 0         ✗ 4321
     ✓ { phase:measure,kind:api }.................: 0.00%  ✓ 0         ✗ 3686
     journey_failed...............................: 25.50% ✓ 717       ✗ 2094
     ✓ { phase:measure,journey:browse }...........: 0.00%  ✓ 0         ✗ 1681
     ✗ { phase:measure,journey:checkout }.........: 85.02% ✓ 613       ✗ 108 
Threshold failures: 3
data_exhausted{phase:measure}: count==0
time="2026-11-20T22:37:01Z" level=error msg="thresholds on metrics 'checks{phase:measure}, data_exhausted{phase:measure}, journey_failed{phase:measure,journey:checkout}' have been crossed"
GATE FAILED  slowshop-load-20261120223615-92eba7
  data_exhausted{phase:measure}: count==0
time="2026-11-20T22:37:01Z" level=error msg="thresholds on metrics 'checks{phase:measure}, data_exhausted{phase:measure}, journey_failed{phase:measure,journey:checkout}' have been crossed"
```

## quickpizza load

```text
     ✓ { phase:measure,endpoint:rate_pizza }........: avg=1.05ms  med=938.96µs p(95)=1.64ms   p(99)=3.13ms   max=5.13ms   count=61 
     ✓ { phase:measure,endpoint:recommend_pizza }...: avg=56.3ms  med=55ms     p(95)=102.63ms p(99)=106.67ms max=107.66ms count=301
     ✓ { phase:measure,endpoint:rate_pizza }........: 61      1.352501/s
     ✓ { phase:measure,endpoint:recommend_pizza }...: 301     6.673816/s
     ✓ { phase:measure,journey:rate }...............: 61      1.352501/s
     ✓ { phase:measure,journey:recommend }..........: 240     5.321315/s
     ✓ { phase:measure,journey:rate }...............: avg=60.67ms med=59ms     p(95)=107ms    p(99)=108.4ms  max=109ms    count=61 
     ✓ { phase:measure,journey:recommend }..........: avg=55.93ms med=54.5ms   p(95)=102.04ms p(99)=107ms    max=108ms    count=240
     ✓ { phase:measure,journey:rate }...............: 0.00%   ✓ 0         ✗ 61  
     ✓ { phase:measure,journey:recommend }..........: 0.00%   ✓ 0         ✗ 240 
     ✓ { phase:measure,journey:rate }...............: 61      1.352501/s
     ✓ { phase:measure,journey:recommend }..........: 240     5.321315/s
GATE PASSED  quickpizza-load-20261120224426-f4335e
```

## node tools/run.mjs lod  (a typo in the profile)

```text
run refused: unknown profile "lod". Known: smoke, load, stress, spike, soak
```

## k6 run -e WORKLOAD=lod src/suites/slowshop/scenario.ts  (k6's own check, without the runner)

```text
Error: Unknown WORKLOAD "lod". Known: smoke, load, stress, spike, soak
```

## RUN_ID=same-1 npm run smoke, twice

```text
run refused: results/same-1 already exists: a run never overwrites earlier evidence
```

## TARGET_URL=http://10.0.0.5:8081 npm run smoke

```text
time="2026-11-20T23:18:32Z" level=error msg="Error: Host not on the approved list: http://10.0.0.5:8081
GATE FAILED  slowshop-smoke-20261120231832-6a6dcb
  Missing or invalid summary: the run proves nothing
exit=107
```

## RATE=500 npm run smoke

```text
time="2026-11-20T23:18:32Z" level=error msg="Error: Over budget: RATE 500 (max 100), VUs 20 (max 200)
GATE FAILED  slowshop-smoke-20261120231832-b8be80
  Missing or invalid summary: the run proves nothing
exit=107
```

## TARGET_ENV=staging npm run smoke

```text
time="2026-11-20T23:18:33Z" level=error msg="Error: Missing secret SLOWSHOP_PASSWORD: set it in the environment, never in a file
GATE FAILED  slowshop-smoke-20261120231832-627e10
  Missing or invalid summary: the run proves nothing
exit=107
```

## TARGET_ENV=prod npm run smoke

```text
time="2026-11-20T23:18:33Z" level=error msg="Error: Unknown TARGET_ENV \"prod\". Known: local, staging
GATE FAILED  slowshop-smoke-20261120231833-c7e000
  Missing or invalid summary: the run proves nothing
exit=107
```

## verify

```text
ok   healthy: exit 0 (expected 0)
ok   wrong-password: exit 99 (expected 99)
```

## act load-gate rate=10 (green)

```text
[performance-gate/gate]   ✅  Success - Set up job
[performance-gate/gate]   ✅  Success - Main actions/checkout@v4 [38.987648ms]
[performance-gate/gate]   ✅  Success - Main actions/setup-node@v4 [582.366085ms]
[performance-gate/gate]   ✅  Success - Main grafana/setup-k6-action@v1 [931.595178ms]
[performance-gate/gate]   ✅  Success - Main npm ci [849.352821ms]
[performance-gate/gate]   | GATE PASSED  slowshop-smoke-20261120231035-0da849
[performance-gate/gate]   ✅  Success - Main Smoke [356.9189ms]
[performance-gate/gate]   | GATE PASSED  slowshop-load-20261120231035-e5abb8
[performance-gate/gate]   ✅  Success - Main Load gate [45.352514977s]
[performance-gate/gate]   ✅  Success - Main Keep the run records [476.406425ms]
[performance-gate/gate]   ✅  Success - Post actions/setup-node@v4 [166.585683ms]
[performance-gate/gate]   ✅  Success - Complete job
[performance-gate/gate] 🏁  Job succeeded
```

## act load-gate rate=30 with thread_starve (red)

```text
[performance-gate/gate]   | GATE PASSED  slowshop-smoke-20261120231146-2f6dee
[performance-gate/gate]   | GATE FAILED  slowshop-load-20261120231146-40ec2d
[performance-gate/gate]   ❌  Failure - Main Load gate [46.336147863s]
[performance-gate/gate] exitcode '99': failure
[performance-gate/gate] 🏁  Job failed
```

## act performance.yml

```text
[performance-framework/verify]   | # pass 19
[performance-framework/verify]   ✅  Success - Main npm test [515.538794ms]
[performance-framework/verify]   ✅  Success - Main npm run profiles [894.966938ms]
[performance-framework/verify]   ✅  Success - Post actions/setup-node@v4 [167.767289ms]
[performance-framework/verify]   ✅  Success - Complete job
[performance-framework/verify] 🏁  Job succeeded
```

## Jenkins perf-framework #1 (green)

```text
[2026-11-20T23:13:45.594Z] GATE PASSED  slowshop-smoke-20261120231345-81ff59
[2026-11-20T23:14:31.159Z] GATE PASSED  slowshop-load-20261120231345-fa5762
[2026-11-20T23:14:33.236Z] Finished: SUCCESS
```

## Jenkins perf-framework #2 RATE=30 + thread_starve (red)

```text
[2026-11-20T23:15:08.914Z] GATE PASSED  slowshop-smoke-20261120231508-7584db
[2026-11-20T23:15:55.605Z] GATE FAILED  slowshop-load-20261120231509-d38e58
[2026-11-20T23:15:55.804Z] Recording test results
test report #2: failCount 4 (gates of the load run)
```

## OTEL=true RATE=30 load with thread_starve: run folder

```text
gate.json
junit.xml
k6.log
manifest.json
report.html
summary.json
time="2026-11-20T23:21:15Z" level=warning msg="slow journey browse 301ms trace=7eb8af49e99aa4b642722be081e04755" source=console
time="2026-11-20T23:21:15Z" level=warning msg="slow journey browse 302ms trace=cd03ad97bc5f58ac5bc629f8a1620a88" source=console
```

