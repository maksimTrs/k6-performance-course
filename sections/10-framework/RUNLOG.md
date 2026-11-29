# Section 10 run log

Real commands and the real tail of their output, on the build box
(k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64), Node v20.20.2, 2026-11-18).
Blank lines and live progress lines are removed; nothing else is edited.
Targets: QuickPizza on :3333, SlowShop on :8081.

## The framework (`/framework`)

### Quality gate

```text
$ cd framework && make check
npx tsc --noEmit
npx eslint .
npx prettier --check .
Checking formatting...
All matched files use Prettier code style!
```

### All six profiles load (no load sent)

```text
$ cd framework && make profiles && make profiles TEST=tests/slowshop.test.ts
ok    smoke
ok    load
ok    stress
ok    spike
ok    breakpoint
ok    soak
ok    smoke
ok    load
ok    stress
ok    spike
ok    breakpoint
ok    soak
```

### Smoke, QuickPizza

```text
$ cd framework && make smoke
    checks
    ✓ 'rate==1' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=100.09ms
    ✓ 'p(99)<1500' p(99)=121.6ms
    http_req_failed
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 318     10.210685/s
    checks_succeeded...: 100.00% 318 out of 318
    checks_failed......: 0.00%   0 out of 318
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    HTTP
    http_req_duration..............: avg=72.56ms min=18.35ms  med=71.6ms p(90)=90.28ms p(95)=100.09ms p(99)=121.6ms max=128.59ms
      { expected_response:true }...: avg=72.56ms min=18.35ms  med=71.6ms p(90)=90.28ms p(95)=100.09ms p(99)=121.6ms max=128.59ms
    http_req_failed................: 0.00% 0 out of 159
    http_reqs......................: 159   5.105342/s
    EXECUTION
    iteration_duration.............: avg=1.16s   min=697.33ms med=1.2s   p(90)=1.58s   p(95)=1.66s    p(99)=1.69s   max=1.69s   
    iterations.....................: 53    1.701781/s
    vus............................: 1     min=1        max=2
    vus_max........................: 2     min=2        max=2
    NETWORK
    data_received..................: 60 kB 1.9 kB/s
    data_sent......................: 29 kB 946 B/s
```

### Smoke, SlowShop

```text
$ cd framework && make smoke APP=slowshop
    http_req_duration
    ✓ 'p(95)<500' p(95)=2.8ms
    ✓ 'p(99)<1500' p(99)=3.39ms
    http_req_failed
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 240     7.87352/s
    checks_succeeded...: 100.00% 240 out of 240
    checks_failed......: 0.00%   0 out of 240
    ✓ health: status 200
    ✓ health: has a JSON body
    ✓ list products: status 200
    ✓ list products: has a JSON body
    HTTP
    http_req_duration..............: avg=1.58ms min=338.84µs med=1.44ms p(90)=2.73ms p(95)=2.8ms p(99)=3.39ms max=3.78ms
      { expected_response:true }...: avg=1.58ms min=338.84µs med=1.44ms p(90)=2.73ms p(95)=2.8ms p(99)=3.39ms max=3.78ms
    http_req_failed................: 0.00% 0 out of 120
    http_reqs......................: 120   3.93676/s
    EXECUTION
    iteration_duration.............: avg=1.01s  min=526.83ms med=1.03s  p(90)=1.45s  p(95)=1.47s p(99)=1.48s  max=1.49s 
    iterations.....................: 60    1.96838/s
    vus............................: 2     min=2        max=2
    vus_max........................: 2     min=2        max=2
    NETWORK
    data_received..................: 52 kB 1.7 kB/s
    data_sent......................: 14 kB 465 B/s
```

### Load profile, 20x shorter, QuickPizza

```text
$ cd framework && make pizza PROFILE=load TIME_SCALE=0.05
    ✓ 'rate>0.99' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=108.77ms
    ✓ 'p(99)<1500' p(99)=122.03ms
      {name:POST /api/pizza}
      ✓ 'p(95)<400' p(95)=121.83ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 1224    41.623714/s
    checks_succeeded...: 100.00% 1224 out of 1224
    checks_failed......: 0.00%   0 out of 1224
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    ✓ rate pizza: status 201
    ✓ rate pizza: has a JSON body
    HTTP
    http_req_duration..............: avg=56.29ms min=4.32ms  med=67.42ms p(90)=87.91ms  p(95)=108.77ms p(99)=122.03ms max=140.29ms
      { expected_response:true }...: avg=56.29ms min=4.32ms  med=67.42ms p(90)=87.91ms  p(95)=108.77ms p(99)=122.03ms max=140.29ms
      { name:POST /api/pizza }.....: avg=74.86ms min=19.98ms med=75.33ms p(90)=116.98ms p(95)=121.83ms p(99)=125.86ms max=140.29ms
    http_req_failed................: 0.00%  0 out of 612
    http_reqs......................: 612    20.811857/s
    EXECUTION
    iteration_duration.............: avg=3.16s   min=1.98s   med=3.13s   p(90)=3.76s    p(95)=3.98s    p(99)=4.25s    max=4.4s    
    iterations.....................: 153    5.202964/s
    vus............................: 2      min=2        max=20
    vus_max........................: 20     min=20       max=20
    NETWORK
    data_received..................: 189 kB 6.4 kB/s
    data_sent......................: 134 kB 4.5 kB/s
```

### Load profile, 20x shorter, SlowShop (browse + buy)

```text
$ cd framework && make shop PROFILE=load TIME_SCALE=0.05
        script: tests/slowshop.test.ts
        output: -
     scenarios: (100.00%) 2 scenarios, 22 max VUs, 57s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=3.5ms
    ✓ 'p(99)<1500' p(99)=5.55ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 1064    35.841152/s
    checks_succeeded...: 100.00% 1064 out of 1064
    checks_failed......: 0.00%   0 out of 1064
    ✓ list products: status 200
    ✓ list products: has a JSON body
    ✓ open product: status 200
    ✓ open product: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ add to cart: status 201
    ✓ add to cart: has a JSON body
    ✓ checkout: status 201
    ✓ checkout: has a JSON body
    ✓ read order: status 200
    ✓ read order: has a JSON body
    HTTP
    http_req_duration..............: avg=1.83ms min=529.81µs med=1.74ms p(90)=2.88ms p(95)=3.5ms p(99)=5.55ms max=6.29ms
      { expected_response:true }...: avg=1.83ms min=529.81µs med=1.74ms p(90)=2.88ms p(95)=3.5ms p(99)=5.55ms max=6.29ms
    http_req_failed................: 0.00%  0 out of 532
    http_reqs......................: 532    17.920576/s
    EXECUTION
    iteration_duration.............: avg=2.06s  min=1.06s    med=2.05s  p(90)=2.6s   p(95)=2.76s p(99)=3.29s  max=3.51s 
    iterations.....................: 249    8.387638/s
    vus............................: 1      min=1        max=22
    vus_max........................: 22     min=22       max=22
    NETWORK
    data_received..................: 725 kB 24 kB/s
    data_sent......................: 77 kB  2.6 kB/s
```

### Bundled contract test (zod via esbuild)

```text
$ cd framework && make run-bundle
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: dist/contract.test.js
        output: -
     scenarios: (100.00%) 1 scenario, 1 max VUs, 10m30s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 15      16.758223/s
    checks_succeeded...: 100.00% 15 out of 15
    checks_failed......: 0.00%   0 out of 15
    ✓ status 200
    ✓ body matches the contract
    ✓ asked vegetarian, got vegetarian
    HTTP
    http_req_duration..............: avg=59.3ms   min=15.35ms  med=63.52ms  max=106.57ms p(90)=70.12ms  p(95)=81.49ms 
      { expected_response:true }...: avg=59.3ms   min=15.35ms  med=63.52ms  max=106.57ms p(90)=70.12ms  p(95)=81.49ms 
    http_req_failed................: 0.00%  0 out of 15
    http_reqs......................: 15     16.758223/s
    EXECUTION
    iteration_duration.............: avg=178.98ms min=147.95ms med=162.39ms max=239.14ms p(90)=217.39ms p(95)=228.26ms
    iterations.....................: 5      5.586074/s
    NETWORK
    data_received..................: 5.4 kB 6.1 kB/s
    data_sent......................: 2.9 kB 3.2 kB/s
```

### What k6 would run for the breakpoint profile

```text
$ cd framework && k6 inspect -e PROFILE=breakpoint tests/quickpizza.test.ts | head -60
{
  "paused": null,
  "vus": null,
  "duration": null,
  "iterations": null,
  "stages": null,
  "scenarios": {
    "quickpizza_order": {
      "executor": "ramping-arrival-rate",
      "startTime": null,
      "gracefulStop": null,
      "env": null,
      "exec": "default",
      "tags": null,
      "startRate": 5,
      "timeUnit": "1s",
      "stages": [
        {
          "duration": "20m0s",
          "target": 400
        }
      ],
      "preAllocatedVUs": 50,
      "maxVUs": 500
    }
  },
  "executionSegment": null,
  "executionSegmentSequence": null,
  "noSetup": null,
  "setupTimeout": null,
  "noTeardown": null,
  "teardownTimeout": null,
  "handleSummaryTimeout": null,
  "rps": null,
  "dns": {
    "ttl": null,
    "select": null,
    "policy": null
  },
  "maxRedirects": null,
  "userAgent": null,
  "batch": null,
  "batchPerHost": null,
  "httpDebug": null,
  "httpDebugRedact": null,
  "insecureSkipTLSVerify": null,
  "tlsCipherSuites": null,
  "tlsVersion": null,
  "tlsAuth": null,
  "tlsAIAFetch": null,
  "throw": null,
  "thresholds": {
    "checks": [
      "rate\u003e0.90"
    ],
    "http_req_duration": [
      {
        "threshold": "p(95)\u003c2000",
        "abortOnFail": true,
        "delayAbortEval": "10s"
```

## Lesson files (`sections/10-framework/final`)

### 10.1 folder layout

```text
$ cd sections/10-framework/final && k6 run 01_folder_layout.ts
    checks
    ✓ 'rate==1' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=92.85ms
    ✓ 'p(99)<1500' p(99)=111.14ms
    http_req_failed
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 168     5.173203/s
    checks_succeeded...: 100.00% 168 out of 168
    checks_failed......: 0.00%   0 out of 168
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    HTTP
    http_req_duration..............: avg=65.84ms min=17.23ms med=67.32ms p(90)=77.49ms p(95)=92.85ms p(99)=111.14ms max=123ms
      { expected_response:true }...: avg=65.84ms min=17.23ms med=67.32ms p(90)=77.49ms p(95)=92.85ms p(99)=111.14ms max=123ms
    http_req_failed................: 0.00% 0 out of 84
    http_reqs......................: 84    2.586602/s
    EXECUTION
    iteration_duration.............: avg=2.24s   min=1.35s   med=2.21s   p(90)=2.88s   p(95)=3s      p(99)=3.02s    max=3.02s
    iterations.....................: 28    0.862201/s
    vus............................: 1     min=1       max=2
    vus_max........................: 2     min=2       max=2
    NETWORK
    data_received..................: 30 kB 908 B/s
    data_sent......................: 19 kB 575 B/s
```

### 10.2 modules

```text
$ cd sections/10-framework/final && k6 run 02_modules.ts
        output: -
     scenarios: (100.00%) 1 scenario, 1 max VUs, 10m30s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 6       51.978085/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ not more toppings than asked
    ✓ excluded tool was respected
    HTTP
    http_req_duration..............: avg=38.1ms  min=21.72ms med=34.15ms max=58.43ms p(90)=53.57ms p(95)=56ms   
      { expected_response:true }...: avg=38.1ms  min=21.72ms med=34.15ms max=58.43ms p(90)=53.57ms p(95)=56ms   
    http_req_failed................: 0.00%  0 out of 3
    http_reqs......................: 3      25.989043/s
    EXECUTION
    iteration_duration.............: avg=38.42ms min=22.23ms med=34.39ms max=58.65ms p(90)=53.8ms  p(95)=56.23ms
    iterations.....................: 3      25.989043/s
    NETWORK
    data_received..................: 2.2 kB 19 kB/s
    data_sent......................: 900 B  7.8 kB/s
```

### 10.2 k6 deps

```text
$ cd sections/10-framework/final && k6 deps 02_modules.ts
Build Dependencies:
  k6: *
Imports:
  file:///home/ubuntu/k6c/a5/framework/config/environments.ts
  file:///home/ubuntu/k6c/a5/sections/10-framework/final/02_modules.ts
  https://jslib.k6.io/k6-utils/1.4.0/index.js
  k6
  k6/http
Custom Build Required: no
```

### 10.2 npm import fails (zod import uncommented and used, in a copy)

```text
$ cd sections/10-framework/final && sed 's#^//     import { z } from .zod.;#import { z } from "zod"; console.info(z);#' 02_modules.ts > /tmp/a5_02_npm.ts && cp /tmp/a5_02_npm.ts ./tmp_npm_probe.ts && k6 run tmp_npm_probe.ts; rm -f tmp_npm_probe.ts
time="2026-11-18T19:23:24Z" level=error msg="could not initialize 'tmp_npm_probe.ts': could not load JS test 'file:///home/ubuntu/k6c/a5/sections/10-framework/final/tmp_npm_probe.ts': The moduleSpecifier \"zod\" couldn't be recogn
```

### 10.3 thresholds and profiles (smoke)

```text
$ cd sections/10-framework/final && k6 run 03_thresholds_profiles.ts
    checks
    ✓ 'rate==1' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=88.13ms
    ✓ 'p(99)<1500' p(99)=108.83ms
    http_req_failed
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 318     10.166248/s
    checks_succeeded...: 100.00% 318 out of 318
    checks_failed......: 0.00%   0 out of 318
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    HTTP
    http_req_duration..............: avg=68.69ms min=17.66ms med=69.88ms max=116.08ms p(90)=82.37ms p(95)=88.13ms
      { expected_response:true }...: avg=68.69ms min=17.66ms med=69.88ms max=116.08ms p(90)=82.37ms p(95)=88.13ms
    http_req_failed................: 0.00% 0 out of 159
    http_reqs......................: 159   5.083124/s
    EXECUTION
    iteration_duration.............: avg=1.16s   min=706.7ms med=1.11s   max=1.69s    p(90)=1.56s   p(95)=1.62s  
    iterations.....................: 53    1.694375/s
    vus............................: 1     min=1        max=2
    vus_max........................: 2     min=2        max=2
    NETWORK
    data_received..................: 59 kB 1.9 kB/s
    data_sent......................: 29 kB 941 B/s
```

### 10.3 all six profiles inspect

```text
$ cd sections/10-framework/final && for p in smoke load stress spike breakpoint soak; do k6 inspect -e PROFILE=$p 03_thresholds_profiles.ts > /dev/null && echo "ok $p" || echo "FAIL $p"; done
ok smoke
ok load
ok stress
ok spike
ok breakpoint
ok soak
```

### 10.3 unknown profile stops in init

```text
$ cd sections/10-framework/final && k6 run -e PROFILE=nope 03_thresholds_profiles.ts
time="2026-11-18T19:23:55Z" level=error msg="Error: Unknown PROFILE \"nope\". Known: smoke, load, stress, spike, breakpoint, soak\n\tat file:///home/ubuntu/k6c/a5/sections/10-framework/final/03_thresholds_profiles.ts:33:8(48)\n" h
```

### 10.4 environment config

```text
$ cd sections/10-framework/final && k6 run 04_environment_config.ts
        output: -
     scenarios: (100.00%) 1 scenario, 1 max VUs, 10m30s max duration (incl. graceful stop):
time="2026-11-18T19:23:55Z" level=info msg="environment \"local\" -> quickpizza at http://localhost:3333" source=console
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 1       529.256506/s
    checks_succeeded...: 100.00% 1 out of 1
    checks_failed......: 0.00%   0 out of 1
    ✓ quickpizza is ready
    HTTP
    http_req_duration..............: avg=417.09µs min=417.09µs med=417.09µs max=417.09µs p(90)=417.09µs p(95)=417.09µs
      { expected_response:true }...: avg=417.09µs min=417.09µs med=417.09µs max=417.09µs p(90)=417.09µs p(95)=417.09µs
    http_req_failed................: 0.00% 0 out of 1
    http_reqs......................: 1     529.256506/s
    EXECUTION
    iteration_duration.............: avg=895.48µs min=895.48µs med=895.48µs max=895.48µs p(90)=895.48µs p(95)=895.48µs
    iterations.....................: 1     529.256506/s
    NETWORK
    data_received..................: 89 B  47 kB/s
    data_sent......................: 75 B  40 kB/s
```

### 10.4 ENV=ci

```text
$ cd sections/10-framework/final && k6 run -e ENV=ci 04_environment_config.ts | grep -E 'environment|quickpizza is ready'
time="2026-11-18T19:23:55Z" level=info msg="environment \"ci\" -> quickpizza at http://localhost:3333" source=console
        script: 04_environment_config.ts
    ✓ quickpizza is ready
```

### 10.4 unknown environment stops in init

```text
$ cd sections/10-framework/final && k6 run -e ENV=prod 04_environment_config.ts
time="2026-11-18T19:23:55Z" level=error msg="Error: Unknown ENV \"prod\". Known: local, docker, ci\n\tat file:///home/ubuntu/k6c/a5/sections/10-framework/final/04_environment_config.ts:58:8(86)\n" hint="script exception" source=st
```

### 10.5 typed API

```text
$ cd sections/10-framework/final && k6 run 05_typed_api.ts
        script: 05_typed_api.ts
        output: -
     scenarios: (100.00%) 1 scenario, 1 max VUs, 10m30s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 9       78.808662/s
    checks_succeeded...: 100.00% 9 out of 9
    checks_failed......: 0.00%   0 out of 9
    ✓ got a recommendation
    ✓ every ingredient is vegetarian
    ✓ ingredients have a numeric ID
    HTTP
    http_req_duration..............: avg=37.52ms min=26.51ms med=37.62ms max=48.42ms p(90)=46.26ms p(95)=47.34ms
      { expected_response:true }...: avg=37.52ms min=26.51ms med=37.62ms max=48.42ms p(90)=46.26ms p(95)=47.34ms
    http_req_failed................: 0.00%  0 out of 3
    http_reqs......................: 3      26.269554/s
    EXECUTION
    iteration_duration.............: avg=38.01ms min=27.5ms  med=37.84ms max=48.67ms p(90)=46.51ms p(95)=47.59ms
    iterations.....................: 3      26.269554/s
    NETWORK
    data_received..................: 2.2 kB 19 kB/s
    data_sent......................: 660 B  5.8 kB/s
```

### 10.5 tsc is clean

```text
$ cd sections/10-framework/final && npx tsc --noEmit && echo 'tsc: no errors'
tsc: no errors
```

### 10.5 the misspelled field: k6 runs it, tsc reports it (in a copy)

```text
$ cd sections/10-framework/final && sed 's#// recommendPizza({ mustBeVegeterian: true });#recommendPizza({ mustBeVegeterian: true });#' 05_typed_api.ts > tmp_typo_probe.ts && (k6 run -q tmp_typo_probe.ts | grep -E 'checks_succeeded'; npx tsc --noEmit; rm -f tmp_typo_probe.ts)
    checks_succeeded...: 100.00% 9 out of 9
tmp_typo_probe.ts(96,20): error TS2561: Object literal may only specify known properties, but 'mustBeVegeterian' does not exist in type 'Restrictions'. Did you mean to write 'mustBeVegetarian'?
```

### 10.6 plain k6 cannot import zod

```text
$ cd sections/10-framework/final && k6 run 06_contract.test.ts
time="2026-11-18T19:23:59Z" level=error msg="could not initialize '06_contract.test.ts': could not load JS test 'file:///home/ubuntu/k6c/a5/sections/10-framework/final/06_contract.test.ts': The moduleSpecifier \"zod\" couldn't be 
```

### 10.6 bundle, then run

```text
$ cd sections/10-framework/final && node 06_bundling.mjs && k6 run dist/06_contract.test.js
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: dist/06_contract.test.js
        output: -
     scenarios: (100.00%) 1 scenario, 1 max VUs, 10m30s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 5       16.36224/s
    checks_succeeded...: 100.00% 5 out of 5
    checks_failed......: 0.00%   0 out of 5
    ✓ answer matches the contract
    HTTP
    http_req_duration..............: avg=59.89ms min=22.55ms med=45.74ms max=134.96ms p(90)=106.51ms p(95)=120.74ms
      { expected_response:true }...: avg=59.89ms min=22.55ms med=45.74ms max=134.96ms p(90)=106.51ms p(95)=120.74ms
    http_req_failed................: 0.00%  0 out of 5
    http_reqs......................: 5      16.36224/s
    EXECUTION
    iteration_duration.............: avg=61.06ms min=23.42ms med=46.43ms max=135.8ms  p(90)=107.36ms p(95)=121.58ms
    iterations.....................: 5      16.36224/s
    NETWORK
    data_received..................: 4.1 kB 14 kB/s
    data_sent......................: 980 B  3.2 kB/s
```

### 10.7 eslint on the bad example

```text
$ cd sections/10-framework/final && npx eslint -c 07_eslint.config.mjs 07_bad_example.ts
/home/ubuntu/k6c/a5/sections/10-framework/final/07_bad_example.ts
  10:1   error    'k6/experimental/websockets' import is restricted from being used. Use the stable k6/websockets  no-restricted-imports
  15:24  error    No hard-coded hosts. Use baseUrl() from config/environments.ts                                   no-restricted-syntax
  16:9   error    'unused' is assigned a value but never used                                                      @typescript-eslint/no-unused-vars
  17:3   warning  Unexpected console statement. Only these console methods are allowed: info, warn, error          no-console
  18:36  error    Expected '===' and instead saw '=='                                                              eqeqeq
✖ 5 problems (4 errors, 1 warning)
```

### 10.7 eslint on a clean lesson file

```text
$ cd sections/10-framework/final && npx eslint -c 07_eslint.config.mjs 05_typed_api.ts && echo 'eslint: no problems'
eslint: no problems
```

### 10.7 prettier

```text
$ cd sections/10-framework/final && npx prettier --check .
Checking formatting...
All matched files use Prettier code style!
```

### 10.7 the pre-commit script

```text
$ cd sections/10-framework/final && sh ./07_pre-commit.sh; echo "exit code $?"
Checking formatting...
All matched files use Prettier code style!
exit code 0
```

### 10.8 make (help)

```text
$ cd sections/10-framework/final/08_makefile && make
  help       Show this list
  smoke      30 s smoke test of QuickPizza
  pizza      QuickPizza journey: make pizza PROFILE=load TIME_SCALE=0.05
  shop       SlowShop browse + buy: make shop PROFILE=load
  profiles   Validate all six load profiles without sending load
  check      Type check, lint and format check of the framework
```

### 10.8 make profiles

```text
$ cd sections/10-framework/final/08_makefile && make profiles
ok    smoke
ok    load
ok    stress
ok    spike
ok    breakpoint
ok    soak
```

### 10.8 make smoke

```text
$ cd sections/10-framework/final/08_makefile && make smoke
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 312     10.203064/s
    checks_succeeded...: 100.00% 312 out of 312
    checks_failed......: 0.00%   0 out of 312
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    HTTP
    http_req_duration..............: avg=73.07ms min=26.3ms   med=69.14ms p(90)=102.57ms p(95)=110.72ms p(99)=124.66ms max=140.52ms
      { expected_response:true }...: avg=73.07ms min=26.3ms   med=69.14ms p(90)=102.57ms p(95)=110.72ms p(99)=124.66ms max=140.52ms
    http_req_failed................: 0.00% 0 out of 156
    http_reqs......................: 156   5.101532/s
    EXECUTION
    iteration_duration.............: avg=1.17s   min=722.46ms med=1.12s   p(90)=1.53s    p(95)=1.61s    p(99)=1.64s    max=1.66s   
    iterations.....................: 52    1.700511/s
    vus............................: 2     min=2        max=2
    vus_max........................: 2     min=2        max=2
    NETWORK
    data_received..................: 58 kB 1.9 kB/s
    data_sent......................: 29 kB 945 B/s
```

### 10.8 make pizza PROFILE=load TIME_SCALE=0.05

```text
$ cd sections/10-framework/final/08_makefile && make pizza PROFILE=load TIME_SCALE=0.05
      {name:POST /api/pizza}
      ✓ 'p(95)<400' p(95)=113.89ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 1208    40.258369/s
    checks_succeeded...: 100.00% 1208 out of 1208
    checks_failed......: 0.00%   0 out of 1208
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    ✓ rate pizza: status 201
    ✓ rate pizza: has a JSON body
    HTTP
    http_req_duration..............: avg=48.68ms min=4.05ms  med=57.17ms p(90)=80.83ms  p(95)=98.8ms   p(99)=114.61ms max=139.79ms
      { expected_response:true }...: avg=48.68ms min=4.05ms  med=57.17ms p(90)=80.83ms  p(95)=98.8ms   p(99)=114.61ms max=139.79ms
      { name:POST /api/pizza }.....: avg=67.1ms  min=14.31ms med=67.63ms p(90)=107.14ms p(95)=113.89ms p(99)=128.81ms max=139.79ms
    http_req_failed................: 0.00%  0 out of 604
    http_reqs......................: 604    20.129184/s
    EXECUTION
    iteration_duration.............: avg=3.21s   min=2.15s   med=3.17s   p(90)=3.85s    p(95)=4.07s    p(99)=4.34s    max=4.4s    
    iterations.....................: 151    5.032296/s
    vus............................: 1      min=1        max=20
    vus_max........................: 20     min=20       max=20
    NETWORK
    data_received..................: 189 kB 6.3 kB/s
    data_sent......................: 132 kB 4.4 kB/s
```

## Assignment solution

### ratings test

```text
$ cd sections/10-framework/assignments && k6 run solution/ratings.test.ts
    http_req_duration
    ✓ 'p(95)<500' p(95)=70.88ms
    ✓ 'p(99)<1500' p(99)=101.65ms
      {name:GET /api/ratings}
      ✓ 'p(95)<300' p(95)=2.83ms
    http_req_failed
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 240     7.193036/s
    checks_succeeded...: 100.00% 240 out of 240
    checks_failed......: 0.00%   0 out of 240
    ✓ register: status 201
    ✓ register: has a JSON body
    ✓ login: status 200
    ✓ login: has a JSON body
    ✓ recommend pizza: status 200
    ✓ recommend pizza: has a JSON body
    ✓ rate: status 201
    ✓ rate: has a JSON body
    ✓ read ratings: status 200
    ✓ read ratings: has a JSON body
    ✓ my rating is in the list
    ✓ delete ratings: status 204
    ✓ read ratings again: status 200
    ✓ read ratings again: has a JSON body
    ✓ list is empty after delete
    HTTP
    http_req_duration..............: avg=27.17ms min=558.87µs med=5.25ms   p(90)=65.1ms p(95)=70.88ms p(99)=101.65ms max=105.63ms
      { expected_response:true }...: avg=27.17ms min=558.87µs med=5.25ms   p(90)=65.1ms p(95)=70.88ms p(99)=101.65ms max=105.63ms
      { name:GET /api/ratings }....: avg=1.05ms  min=603.31µs med=773.62µs p(90)=1.66ms p(95)=2.83ms  p(99)=3.62ms   max=3.62ms  
    http_req_failed................: 0.00% 0 out of 112
    http_reqs......................: 112   3.35675/s
    EXECUTION
    iteration_duration.............: avg=4.14s   min=3.17s    med=4.11s    p(90)=4.75s  p(95)=4.79s   p(99)=4.84s    max=4.85s   
    iterations.....................: 16    0.479536/s
    vus............................: 1     min=1        max=2
    vus_max........................: 2     min=2        max=2
    NETWORK
    data_received..................: 27 kB 810 B/s
    data_sent......................: 19 kB 583 B/s
```


## Lane 6 checks (2026-11-18, lane 6 box, k6 v2.4.0)

- An UNUSED `import { z } from 'zod'` in a .ts file runs (6/6 checks): esbuild drops it. Used (`z.string();` on the same line) it fails with
  `The moduleSpecifier "zod" couldn't be recognised as something k6 supports.` The 11.2 recording types `z.string();` for that reason.
- `06_bundling.mjs` WITHOUT `mainFields` still builds `dist/06_contract.test.js  120.9 kB` (zod resolves through its "exports" map);
  the comment that claimed "Could not resolve zod" was replaced.
- `npx tsc --noEmit` in `start/` needs `npm ci` in `framework/` too (framework files resolve `k6` types from `framework/node_modules`).
  With that: `tsc ok`, and `sh ./07_pre-commit.sh` exits 0.
- `make pizza PROFILE=load TIME_SCALE=0.05` (from start/08_makefile with the final Makefile): wall time 30.2 s, all thresholds pass, vus max=20.
