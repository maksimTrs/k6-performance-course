# Section 5: run log

Build box: Ubuntu 24.04, 16 vCPU, Docker 29.10.0, k6 v2.4.0. Date: 2026-11-18. Real commands and real output.

Target for the lesson-size runs: `http://localhost:3343`, the QuickPizza copy capped at 1 CPU and 256 MB
(`apps/quickpizza/compose.yaml`, profile `limited`), restarted before each run. The short `08_profiles` runs
used a private uncapped copy on port 3344. `before:` and `after:` lines are `docker stats` for the container.
Progress lines are removed and lines are cut at 175 characters.

## Summary of the numbers

| Run | Load | Result | p95 | Errors | Exit |
|---|---|---|---|---|---|
| 5.1 smoke | 3 VUs, 30 s | pass | 97 ms | 0 % | 0 |
| 5.2 load | 50 VUs, 2 min, 36 req/s average | pass | 98 ms | 0 % | 0 |
| 5.3 stress | 50, 100, 200 VUs, 3 min | pass, degraded: CPU at 100 % on the 200-VU step | 993 ms | 0.44 % (70 failed pizzas) | 0 |
| 5.4 spike | 10 to 300 VUs in 5 s | pass under its 10 % rule, degraded | 1.32 s | 2.86 % (258 failed pizzas) | 0 |
| 5.5 breakpoint, run 1 | ramp 10 to 310 req/s | aborted after 50 s at about 110 req/s | 1074 ms | 1.29 % | 99 |
| 5.5 breakpoint, run 2 | same | aborted after 60 s at about 130 req/s | 1259 ms | 1.49 % | 99 |
| 5.6 soak | 25 VUs, 4 min | pass; early p95 98 ms, late p95 101 ms; memory 8 MB before, 13 MB after | 100 ms | 0 % | 0 |
| assignment, find limit x3 | ramp 10 to 400 req/s, p95 limit 500 ms | aborted at 98, 101, 101 req/s | 697, 612, 577 ms | 0 to 0.03 % | 99 |
| assignment, confirm | 60 req/s for 1 min | pass, 0 dropped iterations | 103 ms | 0 % | 0 |

The two breakpoint runs differ by 20 req/s. One run is not "the" limit; the assignment asks for three.

## Does more CPU move the limit? (demo for lesson 2.5)

Same script (`05_breakpoint.js`), same container, restarted, with a different CPU cap each time:

| CPU cap | Rate when stopped | p95 at the stop | CPU used by the container |
|---|---|---|---|
| 1 | 110 and 130 req/s (two runs) | 1074 and 1259 ms | 100 % (at the cap) |
| 2 | 130 and 142 req/s (two runs) | 1297 and 857 ms | 96 % at 45 s |
| 4 | 122 req/s | 997 ms | 122 % at 45 s |
| none (16 cores, private copy on 3344) | 138 req/s | 429 ms (stopped by the error rule) | 132 % at 45 s |

Four times the CPU did not move the limit beyond the run-to-run spread. The container never used much more
than one core. The application log during the uncapped run shows where the requests died:

```
$ docker logs --since 6m a2-quickpizza 2>&1 | grep -o '"msg":"[^"]*","err":"[^"]*"' | sort | uniq -c | sort -rn | head -3
    125 "msg":"Storing recommendation in catalog","err":"making http request: Post \"
    115 "msg":"Failed to save recommendation","err":"context canceled"
      2 "msg":"Requesting ingredients","err":"querying http://localhost:3333/api/ingredients/mozzarella: Get \"
$ docker logs --since 6m a2-quickpizza 2>&1 | grep '"status":500' | grep -o '"path":"[^"]*"' | sort | uniq -c
      1 "path":"/api/ingredients/olive_oil"
    115 "path":"/api/internal/recommendations"
    132 "path":"/api/pizza"
```

The failing step is saving the pizza (an internal call to the catalog service, which writes to the database).
That step, not CPU, is the limit. VERIFY (not established by these runs): that the cause is the in-memory
SQLite database allowing one writer at a time.

```
### cpus=2 NanoCpus=2000000000
at 45 s: cpu=96.02% mem=15.78MiB / 256MiB
BREAKPOINT REPORT for http://localhost:3343
  test ran for        66 s of a 150 s ramp
  rate when stopped   about 142 requests per second
  requests sent       4794
  errors              1.88 %
  p95 response time   857 ms
  dropped iterations  85
  result: limit found, test aborted by a threshold
time="2026-11-18T19:40:57Z" level=error msg="thresholds on metrics 'http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test
### cpus=4 NanoCpus=4000000000
at 45 s: cpu=122.22% mem=17.01MiB / 256MiB
BREAKPOINT REPORT for http://localhost:3343
  test ran for        56 s of a 150 s ramp
  rate when stopped   about 122 requests per second
  requests sent       3473
  errors              1.38 %
  p95 response time   997 ms
  dropped iterations  90
  result: limit found, test aborted by a threshold
time="2026-11-18T19:41:58Z" level=error msg="thresholds on metrics 'http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test
back to NanoCpus=1000000000
 19:41:59 up 55 min, 11 users,  load average: 19.96, 17.16, 15.93
```

```
$ docker restart a2-quickpizza; k6 run -q --no-color -e BASE_URL=http://localhost:3344 05_breakpoint.js
at 45 s: cpu=132.01% mem=21.51MiB / 61.77GiB
BREAKPOINT REPORT for http://localhost:3344
  test ran for        64 s of a 150 s ramp
  rate when stopped   about 138 requests per second
  requests sent       4619
  errors              1.08 %
  p95 response time   429 ms
  dropped iterations  34
  result: limit found, test aborted by a threshold
time="2026-11-18T19:43:22Z" level=error msg="thresholds on metrics 'http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test
at 75 s: cpu=0.00% mem=41.46MiB / 61.77GiB
 19:43:35 up 57 min, 10 users,  load average: 8.44, 14.22, 15.01
```

## The runs

### 5.1 smoke (3 VUs, 30 s)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 01_smoke.js
before: quickpizza-limited cpu=0.00% mem=8.426MiB / 256MiB
        script: 01_smoke.js
     scenarios: (100.00%) 1 scenario, 3 max VUs, 1m0s max duration (incl. graceful stop):
              * default: 3 looping VUs for 30s (gracefulStop: 30s)
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=96.74ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 135     4.360809/s
    checks_succeeded...: 100.00% 135 out of 135
    checks_failed......: 0.00%   0 out of 135
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    HTTP
    http_req_duration..............: avg=27.56ms min=386.72µs med=3.31ms max=105ms p(90)=85.94ms p(95)=96.74ms
      { expected_response:true }...: avg=27.56ms min=386.72µs med=3.31ms max=105ms p(90)=85.94ms p(95)=96.74ms
    http_req_failed................: 0.00% 0 out of 90
    http_reqs......................: 90    2.907206/s
    EXECUTION
    iteration_duration.............: avg=2.05s   min=2s       med=2.06s  max=2.1s  p(90)=2.09s   p(95)=2.1s   
    iterations.....................: 45    1.453603/s
    vus............................: 3     min=3       max=3
    vus_max........................: 3     min=3       max=3
    NETWORK
    data_received..................: 64 kB 2.1 kB/s
    data_sent......................: 14 kB 442 B/s
default ✓ [ 100% ] 3 VUs  30s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=9.25MiB / 256MiB
```

### 5.2 load (50 VUs, 2 min)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 02_load.js
before: quickpizza-limited cpu=0.00% mem=8.414MiB / 256MiB
        script: 02_load.js
     scenarios: (100.00%) 1 scenario, 50 max VUs, 2m30s max duration (incl. graceful stop):
              * default: Up to 50 looping VUs for 2m0s over 3 stages (gracefulRampDown: 30s, gracefulStop: 30s)
default ↓ [ 100% ] 03/50 VUs  2m0s
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=98.06ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 6651    54.695537/s
    checks_succeeded...: 100.00% 6651 out of 6651
    checks_failed......: 0.00%   0 out of 6651
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    HTTP
    http_req_duration..............: avg=29.72ms min=239.63µs med=6.33ms max=114.43ms p(90)=88.5ms p(95)=98.06ms
      { expected_response:true }...: avg=29.72ms min=239.63µs med=6.33ms max=114.43ms p(90)=88.5ms p(95)=98.06ms
    http_req_failed................: 0.00%  0 out of 4434
    http_reqs......................: 4434   36.463692/s
    EXECUTION
    iteration_duration.............: avg=2.06s   min=2s       med=2.06s  max=2.11s    p(90)=2.1s   p(95)=2.1s   
    iterations.....................: 2217   18.231846/s
    vus............................: 1      min=1         max=50
    vus_max........................: 50     min=50        max=50
    NETWORK
    data_received..................: 3.1 MB 26 kB/s
    data_sent......................: 674 kB 5.5 kB/s
default ✓ [ 100% ] 00/50 VUs  2m0s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=13.79MiB / 256MiB
```

### 5.3 stress (50, 100, 200 VUs)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 03_stress.js
before: quickpizza-limited cpu=0.00% mem=8.172MiB / 256MiB
        script: 03_stress.js
     scenarios: (100.00%) 1 scenario, 200 max VUs, 3m30s max duration (incl. graceful stop):
              * default: Up to 200 looping VUs for 3m0s over 7 stages (gracefulRampDown: 30s, gracefulStop: 30s)
default ↓ [ 100% ] 008/200 VUs  3m0s
  █ THRESHOLDS 
    http_req_duration
    ✓ 'p(95)<2000' p(95)=992.61ms
    http_req_failed
    ✓ 'rate<0.05' rate=0.44%
  █ TOTAL RESULTS 
    checks_total.......: 23532  129.485103/s
    checks_succeeded...: 99.40% 23392 out of 23532
    checks_failed......: 0.59%  140 out of 23532
    ✓ quotes: status 200
    ✗ pizza: status 200
      ↳  99% — ✓ 7774 / ✗ 70
    ✗ pizza: has a name
      ↳  99% — ✓ 7774 / ✗ 70
    HTTP
    http_req_duration..............: avg=193.99ms min=213.92µs med=45.15ms max=2.56s p(90)=705.06ms p(95)=992.61ms
      { expected_response:true }...: avg=187.68ms min=213.92µs med=44.38ms max=2.36s p(90)=689.42ms p(95)=954.37ms
    http_req_failed................: 0.44%  70 out of 15688
    http_reqs......................: 15688  86.323402/s
    EXECUTION
    iteration_duration.............: avg=2.38s    min=2s       med=2.1s    max=4.58s p(90)=3.08s    p(95)=3.34s   
    iterations.....................: 7844   43.161701/s
    vus............................: 2      min=2           max=200
    vus_max........................: 200    min=200         max=200
    NETWORK
    data_received..................: 11 MB  61 kB/s
    data_sent......................: 2.4 MB 13 kB/s
default ✓ [ 100% ] 000/200 VUs  3m0s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=26.49MiB / 256MiB
```

CPU and memory of the container during the stress run, sampled about every 5 s (`docker stats`):

```
0.00% 8.172MiB 4.45% 9.641MiB 7.30% 10.88MiB 8.57% 11.44MiB 11.83% 11.78MiB 16.05% 11.8MiB 16.91% 12.89MiB 19.63% 13.46MiB 17.75% 13.65MiB 16.83% 
14.18MiB 18.57% 14.07MiB 18.45% 14.03MiB 19.35% 14.41MiB 22.81% 14.46MiB 26.24% 15.28MiB 30.21% 15.87MiB 34.66% 15.56MiB 38.72% 17.24MiB 43.79% 
16.9MiB 50.54% 17.19MiB 51.27% 17.29MiB 59.91% 16.36MiB 64.22% 16.95MiB 71.19% 17.53MiB 76.60% 17.59MiB 78.30% 18.04MiB 75.55% 18.21MiB 100.04% 
20.75MiB 101.37% 28.18MiB 102.45% 34.03MiB 102.35% 38.48MiB 102.16% 40.58MiB 101.04% 36.87MiB 101.42% 38.94MiB 101.57% 36.13MiB 103.27% 40.69MiB
```

### 5.4 spike (10 to 300 VUs in 5 s)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 04_spike.js
before: quickpizza-limited cpu=0.00% mem=8.316MiB / 256MiB
        script: 04_spike.js
     scenarios: (100.00%) 1 scenario, 300 max VUs, 2m15s max duration (incl. graceful stop):
              * default: Up to 300 looping VUs for 1m45s over 7 stages (gracefulRampDown: 30s, gracefulStop: 30s)
  █ THRESHOLDS 
    http_req_failed
    ✓ 'rate<0.10' rate=2.86%
  █ TOTAL RESULTS 
    checks_total.......: 13485  127.648833/s
    checks_succeeded...: 96.17% 12969 out of 13485
    checks_failed......: 3.82%  516 out of 13485
    ✓ quotes: status 200
    ✗ pizza: status 200
      ↳  94% — ✓ 4237 / ✗ 258
    ✗ pizza: has a name
      ↳  94% — ✓ 4237 / ✗ 258
    HTTP
    http_req_duration..............: avg=278.03ms min=186.74µs med=55.5ms  max=2.68s p(90)=997.19ms p(95)=1.32s
      { expected_response:true }...: avg=236.9ms  min=186.74µs med=49.59ms max=2.68s p(90)=863.35ms p(95)=1.13s
    http_req_failed................: 2.86%  258 out of 8990
    http_reqs......................: 8990   85.099222/s
    EXECUTION
    iteration_duration.............: avg=2.55s    min=2s       med=2.31s   max=4.97s p(90)=3.4s     p(95)=3.69s
    iterations.....................: 4495   42.549611/s
    vus............................: 1      min=1           max=300
    vus_max........................: 300    min=300         max=300
    NETWORK
    data_received..................: 6.2 MB 59 kB/s
    data_sent......................: 1.4 MB 13 kB/s
default ✓ [ 100% ] 000/300 VUs  1m45s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=30.07MiB / 256MiB
```

### 5.5 breakpoint, run 1 (one CPU)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 05_breakpoint.js
before: quickpizza-limited cpu=0.00% mem=11.42MiB / 256MiB
        script: 05_breakpoint.js
     scenarios: (100.00%) 1 scenario, 500 max VUs, 3m0s max duration (incl. graceful stop):
              * breakpoint: Up to 310.00 iterations/s for 2m30s over 1 stages (maxVUs: 50-500, gracefulStop: 30s)
BREAKPOINT REPORT for http://localhost:3343
  test ran for        50 s of a 150 s ramp
  rate when stopped   about 110 requests per second
  requests sent       2799
  errors              1.29 %
  p95 response time   1074 ms
  dropped iterations  75
  result: limit found, test aborted by a threshold
breakpoint ✗ [  33% ] 094/125 VUs  0m50.0s/2m30s  109.99 iters/s
time="2026-11-18T19:09:13Z" level=error msg="thresholds on metrics 'http_req_duration, http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test prema
exit code: 99
after: quickpizza-limited cpu=2.18% mem=43.69MiB / 256MiB
```

### 5.5 breakpoint, run 2 (one CPU, after a restart)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 05_breakpoint.js
before: quickpizza-limited cpu=0.00% mem=8.367MiB / 256MiB
        script: 05_breakpoint.js
     scenarios: (100.00%) 1 scenario, 500 max VUs, 3m0s max duration (incl. graceful stop):
              * breakpoint: Up to 310.00 iterations/s for 2m30s over 1 stages (maxVUs: 50-500, gracefulStop: 30s)
BREAKPOINT REPORT for http://localhost:3343
  test ran for        60 s of a 150 s ramp
  rate when stopped   about 130 requests per second
  requests sent       3885
  errors              1.49 %
  p95 response time   1259 ms
  dropped iterations  134
  result: limit found, test aborted by a threshold
breakpoint ✗ [  40% ] 180/184 VUs  1m00.0s/2m30s  129.99 iters/s
time="2026-11-18T19:33:06Z" level=error msg="thresholds on metrics 'http_req_duration, http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test prema
exit code: 99
after: quickpizza-limited cpu=7.05% mem=61.03MiB / 256MiB
```

### 2.5 / 5.5 breakpoint with two CPUs (docker update --cpus 2 quickpizza-limited)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 05_breakpoint.js
before: quickpizza-limited cpu=0.00% mem=8.25MiB / 256MiB
        script: 05_breakpoint.js
     scenarios: (100.00%) 1 scenario, 500 max VUs, 3m0s max duration (incl. graceful stop):
              * breakpoint: Up to 310.00 iterations/s for 2m30s over 1 stages (maxVUs: 50-500, gracefulStop: 30s)
breakpoint ✗ [  40% ] 093/201 VUs  1m00.0s/2m30s  129.99 iters/s
BREAKPOINT REPORT for http://localhost:3343
  test ran for        60 s of a 150 s ramp
  rate when stopped   about 130 requests per second
  requests sent       3851
  errors              1.43 %
  p95 response time   1297 ms
  dropped iterations  151
  result: limit found, test aborted by a threshold
breakpoint ✗ [  40% ] 093/201 VUs  1m00.0s/2m30s  129.99 iters/s
time="2026-11-18T19:34:22Z" level=error msg="thresholds on metrics 'http_req_duration, http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test prema
exit code: 99
after: quickpizza-limited cpu=7.42% mem=64.6MiB / 256MiB
```

### 5.6 soak, first run (10 VUs, 4 min)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 06_soak.js
before: quickpizza-limited cpu=0.00% mem=8.504MiB / 256MiB
        script: 06_soak.js
     scenarios: (100.00%) 1 scenario, 10 max VUs, 4m30s max duration (incl. graceful stop):
              * default: Up to 10 looping VUs for 4m0s over 3 stages (gracefulRampDown: 30s, gracefulStop: 30s)
default ↓ [ 100% ] 01/10 VUs  4m0s
  █ THRESHOLDS 
    http_req_duration{phase:early}
    ✓ 'p(95)<500' p(95)=96.13ms
    http_req_duration{phase:late}
    ✓ 'p(95)<500' p(95)=97.83ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 2062    8.55542/s
    checks_succeeded...: 100.00% 2062 out of 2062
    checks_failed......: 0.00%   0 out of 2062
    ✓ quotes: status 200
    ✓ pizza: status 200
    HTTP
    http_req_duration..............: avg=29.36ms min=348.87µs med=5.05ms max=108.83ms p(90)=86.24ms p(95)=97.18ms
      { expected_response:true }...: avg=29.36ms min=348.87µs med=5.05ms max=108.83ms p(90)=86.24ms p(95)=97.18ms
      { phase:early }..............: avg=28.5ms  min=372.55µs med=5.05ms max=108.83ms p(90)=85.17ms p(95)=96.13ms
      { phase:late }...............: avg=30.22ms min=348.87µs med=4.78ms max=108.5ms  p(90)=87.14ms p(95)=97.83ms
    http_req_failed................: 0.00%  0 out of 2062
    http_reqs......................: 2062   8.55542/s
    EXECUTION
    iteration_duration.............: avg=2.06s   min=2s       med=2.05s  max=2.11s    p(90)=2.09s   p(95)=2.1s   
    iterations.....................: 1031   4.27771/s
    vus............................: 1      min=1         max=10
    vus_max........................: 10     min=10        max=10
    NETWORK
    data_received..................: 1.5 MB 6.1 kB/s
    data_sent......................: 313 kB 1.3 kB/s
default ✓ [ 100% ] 00/10 VUs  4m0s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=10.96MiB / 256MiB
```

### 5.6 soak, final file (25 VUs, 4 min)

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 06_soak.js
before: quickpizza-limited cpu=0.00% mem=8.309MiB / 256MiB
        script: 06_soak.js
     scenarios: (100.00%) 1 scenario, 25 max VUs, 4m30s max duration (incl. graceful stop):
              * default: Up to 25 looping VUs for 4m0s over 3 stages (gracefulRampDown: 30s, gracefulStop: 30s)
  █ THRESHOLDS 
    http_req_duration{phase:early}
    ✓ 'p(95)<500' p(95)=98.06ms
    http_req_duration{phase:late}
    ✓ 'p(95)<500' p(95)=100.71ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 5134    21.326124/s
    checks_succeeded...: 100.00% 5134 out of 5134
    checks_failed......: 0.00%   0 out of 5134
    ✓ quotes: status 200
    ✓ pizza: status 200
    HTTP
    http_req_duration..............: avg=29.55ms min=223.34µs med=6.72ms max=137.66ms p(90)=89.02ms p(95)=99.53ms 
      { expected_response:true }...: avg=29.55ms min=223.34µs med=6.72ms max=137.66ms p(90)=89.02ms p(95)=99.53ms 
      { phase:early }..............: avg=28.58ms min=223.34µs med=6.1ms  max=137.66ms p(90)=87.51ms p(95)=98.06ms 
      { phase:late }...............: avg=30.53ms min=241.88µs med=6.94ms max=117.09ms p(90)=90.34ms p(95)=100.71ms
    http_req_failed................: 0.00%  0 out of 5134
    http_reqs......................: 5134   21.326124/s
    EXECUTION
    iteration_duration.............: avg=2.06s   min=2s       med=2.06s  max=2.13s    p(90)=2.1s    p(95)=2.1s    
    iterations.....................: 2567   10.663062/s
    vus............................: 2      min=1         max=25
    vus_max........................: 25     min=25        max=25
    NETWORK
    data_received..................: 3.6 MB 15 kB/s
    data_sent......................: 780 kB 3.2 kB/s
default ✓ [ 100% ] 00/25 VUs  4m0s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=12.84MiB / 256MiB
```

### 5.8 profiles: PROFILE=breakpoint with the full summary

```
$ k6 run --no-color -e PROFILE=breakpoint -e BASE_URL=http://localhost:3343 08_profiles.js
before: quickpizza-limited cpu=0.00% mem=10.96MiB / 256MiB
        script: 08_profiles.js
     scenarios: (100.00%) 1 scenario, 500 max VUs, 3m0s max duration (incl. graceful stop):
              * breakpoint: Up to 310.00 iterations/s for 2m30s over 1 stages (maxVUs: 50-500, gracefulStop: 30s)
breakpoint ✗ [  32% ] 111/170 VUs  0m48.0s/2m30s  105.97 iters/s
  █ THRESHOLDS 
    http_req_duration
    ✗ 'p(95)<1000' p(95)=1s
    http_req_failed
    ✗ 'rate<0.01' rate=1.55%
  █ TOTAL RESULTS 
    checks_total.......: 7653   159.450412/s
    checks_succeeded...: 97.90% 7493 out of 7653
    checks_failed......: 2.09%  160 out of 7653
    ✓ quotes: status 200
    ✗ pizza: status 200
      ↳  96% — ✓ 2419 / ✗ 80
    ✗ pizza: has a name
      ↳  96% — ✓ 2419 / ✗ 80
    HTTP
    http_req_duration..............: avg=144.94ms min=287.01µs med=26.05ms max=2.99s p(90)=366.33ms p(95)=1s      
      { expected_response:true }...: avg=119.33ms min=287.01µs med=24.78ms max=2.76s p(90)=278.57ms p(95)=731.39ms
    http_req_failed................: 1.55%  80 out of 5154
    http_reqs......................: 5154   107.383696/s
    EXECUTION
    dropped_iterations.............: 120    2.500202/s
    iteration_duration.............: avg=288.34ms min=7.87ms   med=77.69ms max=3.01s p(90)=1.14s    p(95)=1.55s   
    iterations.....................: 2499   52.066716/s
    vus............................: 163    min=0          max=163
    vus_max........................: 170    min=50         max=170
    NETWORK
    data_received..................: 3.6 MB 75 kB/s
    data_sent......................: 808 kB 17 kB/s
breakpoint ✗ [  32% ] 111/170 VUs  0m48.0s/2m30s  105.97 iters/s
time="2026-11-18T19:19:54Z" level=error msg="thresholds on metrics 'http_req_failed' were crossed; at least one has abortOnFail enabled, stopping test prematurely"
exit code: 99
after: quickpizza-limited cpu=6.59% mem=52.52MiB / 256MiB
```

### 5.8 profiles: smoke from 08_profiles.quick.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 -e PROFILE=smoke -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js
     scenarios: (100.00%) 1 scenario, 3 max VUs, 40s max duration (incl. graceful stop):
              * smoke: 3 looping VUs for 10s (gracefulStop: 30s)
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'p(95)<500' p(95)=95.39ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 30     2.869906/s
smoke ✓ [ 100% ] 3 VUs  10s
exit code: 0
```

### 5.8 profiles: load from 08_profiles.quick.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 -e PROFILE=load -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js
     scenarios: (100.00%) 1 scenario, 20 max VUs, 39s max duration (incl. graceful stop):
              * load: Up to 20 looping VUs for 9s over 3 stages (gracefulRampDown: 30s, gracefulStop: 30s)
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'p(95)<500' p(95)=99.46ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 138   13.033137/s
load ✓ [ 100% ] 00/20 VUs  9s
exit code: 0
```

### 5.8 profiles: stress from 08_profiles.quick.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 -e PROFILE=stress -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js
     scenarios: (100.00%) 1 scenario, 20 max VUs, 51s max duration (incl. graceful stop):
              * stress: Up to 20 looping VUs for 21s over 7 stages (gracefulRampDown: 30s, gracefulStop: 30s)
    ✓ 'p(95)<2000' p(95)=92.37ms
    ✓ 'rate<0.05' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 370    16.264032/s
stress ✓ [ 100% ] 00/20 VUs  21s
exit code: 0
```

### 5.8 profiles: spike from 08_profiles.quick.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 -e PROFILE=spike -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js
     scenarios: (100.00%) 1 scenario, 20 max VUs, 51s max duration (incl. graceful stop):
              * spike: Up to 20 looping VUs for 21s over 7 stages (gracefulRampDown: 30s, gracefulStop: 30s)
    ✓ 'rate<0.10' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 196    8.661448/s
spike ✓ [ 100% ] 00/20 VUs  21s
exit code: 0
```

### 5.8 profiles: breakpoint from 08_profiles.quick.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 -e PROFILE=breakpoint -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js
     scenarios: (100.00%) 1 scenario, 20 max VUs, 45s max duration (incl. graceful stop):
              * breakpoint: Up to 40.00 iterations/s for 15s over 1 stages (maxVUs: 20, gracefulStop: 30s)
    ✓ 'p(95)<1000' p(95)=94.62ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 748    49.712116/s
breakpoint ✓ [ 100% ] 00/20 VUs  15s  39.97 iters/s
exit code: 0
```

### 5.8 profiles: soak from 08_profiles.quick.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 -e PROFILE=soak -e PROFILES_FILE=./08_profiles.quick.json 08_profiles.js
     scenarios: (100.00%) 1 scenario, 10 max VUs, 39s max duration (incl. graceful stop):
              * soak: Up to 10 looping VUs for 9s over 3 stages (gracefulRampDown: 30s, gracefulStop: 30s)
    ✓ 'p(95)<500' p(95)=92.27ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 70    6.641055/s
soak ✓ [ 100% ] 00/10 VUs  9s
exit code: 0
```

### 5.8 profiles: default (smoke) from 08_profiles.json

```
$ k6 run --no-color -e BASE_URL=http://localhost:3344 08_profiles.js
     scenarios: (100.00%) 1 scenario, 3 max VUs, 1m0s max duration (incl. graceful stop):
              * smoke: 3 looping VUs for 30s (gracefulStop: 30s)
smoke ✓ [ 100% ] 3 VUs  30s
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'p(95)<500' p(95)=91.45ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    http_reqs......................: 90    2.903819/s
smoke ✓ [ 100% ] 3 VUs  30s
exit code: 0
```

### 5.8 profiles: a wrong name

```
$ k6 run -q -e PROFILE=typo 08_profiles.js
level=error msg="Error: Unknown PROFILE \"typo\". Use one of: smoke, load, stress, spike, breakpoint, soak\n\tat file:///home/ubuntu/k6c/a2/sections/05-test-types/final/08_pro
exit code: 107
```

### all Section 5 scripts parse (k6 inspect)

```
$ for f in 0[1-6]*.js 08_profiles.js ../assignments/*.js; do k6 inspect $f >/dev/null && echo "ok $f"; done
ok 01_smoke.js
ok 02_load.js
ok 03_stress.js
ok 04_spike.js
ok 05_breakpoint.js
ok 06_soak.js
ok 08_profiles.js
ok ../assignments/solution_confirm.js
ok ../assignments/solution_find_limit.js
exit code: 0
```

### assignment: solution_find_limit.js, run 1

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 solution_find_limit.js
before: quickpizza-limited cpu=0.00% mem=7.695MiB / 256MiB
        script: solution_find_limit.js
     scenarios: (100.00%) 1 scenario, 600 max VUs, 4m30s max duration (incl. graceful stop):
              * find_limit: Up to 400.00 iterations/s for 4m0s over 1 stages (maxVUs: 50-600, gracefulStop: 30s)
find_limit ✗ [  22% ] 083/086 VUs  0m54.0s/4m0s  097.70 iters/s
| stopped after 54 s | 98 req/s | 0.00 % errors | p95 697 ms | 36 dropped |
find_limit ✗ [  22% ] 083/086 VUs  0m54.0s/4m0s  097.70 iters/s
time="2026-11-18T19:35:37Z" level=error msg="thresholds on metrics 'http_req_duration' were crossed; at least one has abortOnFail enabled, stopping test prematurely"
exit code: 99
after: quickpizza-limited cpu=7.99% mem=30.06MiB / 256MiB
```

### assignment: solution_find_limit.js, run 2

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 solution_find_limit.js
before: quickpizza-limited cpu=0.00% mem=8.75MiB / 256MiB
        script: solution_find_limit.js
     scenarios: (100.00%) 1 scenario, 600 max VUs, 4m30s max duration (incl. graceful stop):
              * find_limit: Up to 400.00 iterations/s for 4m0s over 1 stages (maxVUs: 50-600, gracefulStop: 30s)
find_limit ✗ [  23% ] 088/089 VUs  0m56.0s/4m0s  100.96 iters/s
| stopped after 56 s | 101 req/s | 0.03 % errors | p95 612 ms | 39 dropped |
find_limit ✗ [  23% ] 088/089 VUs  0m56.0s/4m0s  100.96 iters/s
time="2026-11-18T19:36:49Z" level=error msg="thresholds on metrics 'http_req_duration' were crossed; at least one has abortOnFail enabled, stopping test prematurely"
exit code: 99
after: quickpizza-limited cpu=0.21% mem=33.7MiB / 256MiB
```

### assignment: solution_find_limit.js, run 3

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 solution_find_limit.js
before: quickpizza-limited cpu=0.00% mem=8.238MiB / 256MiB
        script: solution_find_limit.js
     scenarios: (100.00%) 1 scenario, 600 max VUs, 4m30s max duration (incl. graceful stop):
              * find_limit: Up to 400.00 iterations/s for 4m0s over 1 stages (maxVUs: 50-600, gracefulStop: 30s)
| stopped after 56 s | 101 req/s | 0.03 % errors | p95 577 ms | 29 dropped |
find_limit ✗ [  23% ] 053/079 VUs  0m56.0s/4m0s  100.99 iters/s
time="2026-11-18T19:38:00Z" level=error msg="thresholds on metrics 'http_req_duration' were crossed; at least one has abortOnFail enabled, stopping test prematurely"
exit code: 99
after: quickpizza-limited cpu=0.05% mem=29.33MiB / 256MiB
```

### assignment: solution_confirm.js at 60 req/s

```
$ k6 run --no-color -e BASE_URL=http://localhost:3343 -e RATE=60 solution_confirm.js
before: quickpizza-limited cpu=0.00% mem=8.184MiB / 256MiB
        script: solution_confirm.js
     scenarios: (100.00%) 1 scenario, 300 max VUs, 1m30s max duration (incl. graceful stop):
              * confirm: 60.00 iterations/s for 1m0s (maxVUs: 50-300, gracefulStop: 30s)
  █ THRESHOLDS 
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration
    ✓ 'p(95)<500' p(95)=103.33ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 3600    59.964867/s
    checks_succeeded...: 100.00% 3600 out of 3600
    checks_failed......: 0.00%   0 out of 3600
    ✓ pizza: status 200
    HTTP
    http_req_duration..............: avg=57.86ms min=4.32ms med=57.29ms max=126.24ms p(90)=98.29ms p(95)=103.33ms
      { expected_response:true }...: avg=57.86ms min=4.32ms med=57.29ms max=126.24ms p(90)=98.29ms p(95)=103.33ms
    http_req_failed................: 0.00%  0 out of 3600
    http_reqs......................: 3600   59.964867/s
    EXECUTION
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=57.97ms min=4.48ms med=57.41ms max=126.43ms p(90)=98.42ms p(95)=103.44ms
    iterations.....................: 3600   59.964867/s
    vus............................: 3      min=2         max=5 
    vus_max........................: 50     min=50        max=50
    NETWORK
    data_received..................: 2.9 MB 48 kB/s
    data_sent......................: 806 kB 13 kB/s
confirm ✓ [ 100% ] 000/050 VUs  1m0s  60.00 iters/s
exit code: 0
after: quickpizza-limited cpu=0.00% mem=14.32MiB / 256MiB
```

## Lane 4 re-runs (lane-4 box i-0xxxxxxxxxxxxxxxx, 8 vCPU, k6 v2.4.0, 2026-11-19)

Full outputs of every lesson command were re-run before recording (QuickPizza 3333 and the one-CPU copy 3343 on the
lane box). Two checks for the profiles lesson:

```
$ cd /tmp && k6 run -e PROFILE=smoke -e PROFILES_FILE=./08_profiles.quick.json ~/k6c/verify/sections/05-test-types/final/08_profiles.js
    ✓ 'p(95)<500' p(95)=103.87ms   ... http_reqs: 30   exit code: 0
```
open() resolved ./08_profiles.quick.json next to the SCRIPT although k6 was started in /tmp.

```
$ cd /tmp && k6 run -e PROFILE=typo 08_nocheck.js        (08_profiles.js with the if (!profile) check removed)
level=error msg="TypeError: Cannot read property 'scenario' of undefined\n\tat file:///tmp/08_nocheck.js:47:24(53)\n" hint="script exception"
exit code: 107
```
Without the check a typo does NOT run 1 VU quietly; it crashes with an unhelpful TypeError. The file comment was corrected.

Breakpoint on the lane box (one CPU): two runs both stopped after 58 s at about 126 req/s (p95 1188 / 1242 ms, errors 1.61 / 2.70 %, 111-122 dropped), exit 99.
