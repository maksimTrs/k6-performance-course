# Section 4: run log

Build box: Ubuntu 24.04, 16 vCPU, Docker 29.10.0, k6 v2.4.0. Date: 2026-11-18. Real commands and real output.

k6 runs in this log used `BASE_URL=http://localhost:3344`, a private QuickPizza copy on the box, because the shared
instance on 3333 was being loaded by other work at the time. Lines are cut at 190 characters.

Exit codes other than 0 in this log are the point of the lesson they belong to: 99 (a threshold crossed),
104 (a wrong `--scenario` or `--once` use), 108 (`exec.test.abort` in setup).

### 4.1 lifecycle

```
$ k6 run -q 01_lifecycle.js
level=info msg="init: VU 0 is loading the script" source=console
level=info msg="init: VU 2 is loading the script" source=console
level=info msg="init: VU 1 is loading the script" source=console
level=info msg="init: VU 0 is loading the script" source=console
level=info msg="setup: application is ready" source=console
level=info msg="default: VU 1, iteration 0, status 200" source=console
level=info msg="default: VU 2, iteration 0, status 200" source=console
level=info msg="default: VU 1, iteration 1, status 200" source=console
level=info msg="default: VU 2, iteration 1, status 200" source=console
level=info msg="init: VU 0 is loading the script" source=console
level=info msg="teardown: the test took 0.0 s" source=console
level=info msg="init: VU 0 is loading the script" source=console
    iterations.....................: 4      1249.564214/s
exit code: 0
```

### 4.2 options: 5 VUs for 10 s

```
$ k6 run -q 02_options.js
iterations=50  http_reqs=50  rate=5.0/s  vus_max=5
exit code: 0
```

### 4.2 same script, fixed work from the CLI

```
$ k6 run -q --vus 5 --iterations 20 02_options.js
iterations=20  http_reqs=20  rate=5.0/s  vus_max=5
exit code: 0
```

### 4.3 precedence: script only

```
$ k6 run -q 03_options_precedence.js
level=info msg="effective options: vus=2 duration=3s userAgent=null" source=console
exit code: 0
```

### 4.3 precedence: config file (weakest)

```
$ k6 run -q --config 03_config.json 03_options_precedence.js
level=info msg="effective options: vus=2 duration=3s userAgent=k6-course/1.0" source=console
exit code: 0
```

### 4.3 precedence: environment variable beats the script

```
$ K6_VUS=3 k6 run -q 03_options_precedence.js
level=info msg="effective options: vus=3 duration=3s userAgent=null" source=console
exit code: 0
```

### 4.3 precedence: CLI flag beats everything

```
$ K6_VUS=3 k6 run -q --vus 4 03_options_precedence.js
level=info msg="effective options: vus=4 duration=3s userAgent=null" source=console
exit code: 0
```

### 4.4 GET requests

```
$ k6 run -q 04_get_requests.js
level=info msg="status:   200" source=console
level=info msg="type:     application/json" source=console
level=info msg="duration: 0.51 ms" source=console
level=info msg="body:     {\"quotes\":[\"\\\"Pizza makes anything possible...\\\" - Ernest He..." source=console
level=info msg="first of 6 quotes: \"Pizza makes anything possible...\" - Ernest Hemingway" source=console
level=info msg="doughs without a token: 401 {\"error\":\"authentication failed\"}" source=console
level=info msg="doughs with a token:    200" source=console
level=info msg="  dough 1: Thin, 100 kcal per slice" source=console
level=info msg="  dough 2: Thick, 200 kcal per slice" source=console
level=info msg="  dough 3: Stuffed, 300 kcal per slice" source=console
level=info msg="32 toppings, first: Pepperoni" source=console
level=info msg="unknown type: 400 Unknown ingredient \"pineapple\"" source=console
exit code: 0
```

### 4.5 checks

```
$ k6 run -q --no-color 05_checks.js
  █ TOTAL RESULTS 
    checks_total.......: 60      11.979965/s
    checks_succeeded...: 100.00% 60 out of 60
    checks_failed......: 0.00%   0 out of 60
    ✓ status is 200
    ✓ content type is JSON
    ✓ body has 3 doughs
    ✓ first dough is Thin
    ✓ body is small (under 1 kB)
    ✓ every dough has calories
    HTTP
    http_req_duration..............: avg=820.56µs min=433.61µs med=782.98µs max=1.22ms p(90)=1.09ms p(95)=1.16ms
      { expected_response:true }...: avg=820.56µs min=433.61µs med=782.98µs max=1.22ms p(90)=1.09ms p(95)=1.16ms
    http_req_failed................: 0.00%  0 out of 10
    http_reqs......................: 10     1.996661/s
exit code: 0
```

### 4.6 failed checks, thresholds off

```
$ k6 run -q --no-color --no-thresholds 06_failed_checks.js
time="2026-11-18T19:25:30Z" level=info msg="checks record results. thresholds decide pass or fail. Look at the exit code." source=console
    checks_total.......: 20     3.990418/s
    checks_succeeded...: 80.00% 16 out of 20
    checks_failed......: 20.00% 4 out of 20
    ✗ status is 200
      ↳  80% — ✓ 16 / ✗ 4
exit code: 0
```

### 4.6 failed checks, thresholds on

```
$ k6 run -q --no-color 06_failed_checks.js
time="2026-11-18T19:25:35Z" level=info msg="checks record results. thresholds decide pass or fail. Look at the exit code." source=console
  █ THRESHOLDS 
    ✗ 'rate>0.99' rate=80.00%
    checks_total.......: 20     3.990535/s
    checks_succeeded...: 80.00% 16 out of 20
    checks_failed......: 20.00% 4 out of 20
    ✗ status is 200
      ↳  80% — ✓ 16 / ✗ 4
time="2026-11-18T19:25:35Z" level=error msg="thresholds on metrics 'checks' have been crossed"
exit code: 99
```

### 4.7 random think time

```
$ k6 run -q 07_sleep_think_time.js
think=random  http_reqs=30  rate=2.2/s
exit code: 0
```

### 4.7 no think time

```
$ k6 run -q -e THINK=none 07_sleep_think_time.js
think=none  http_reqs=66736  rate=6672.1/s
exit code: 0
```

### 4.8 plain run

```
$ k6 run -q 08_debugging.js
level=error msg="pizza request failed: 400 {\"error\":\"invalid character 'm' looking for beginning of value\"}\n" source=console
level=info msg="fixed request: 200, pizza \"A Dirty Romana\"" source=console
exit code: 0
```

### 4.8 --http-debug (headers only)

```
$ k6 run -q --http-debug 08_debugging.js
level=info msg="Request:\nPOST /api/pizza HTTP/1.1\nHost: localhost:3344\nUser-Agent: Grafana k6/2.4.0\nContent-Length: 43\nAuthorization: Token abcdef0123456789\nContent-Type: application/j
level=info msg="Response:\nHTTP/1.1 400 Bad Request\nContent-Length: 65\nContent-Type: application/json\nDate: Wed, 18 Nov 2026 19:25:59 GMT\nVary: Origin\n\n\n"
```

### 4.8 --http-debug=full --http-debug-redact (first request)

```
$ k6 run -q --http-debug=full --http-debug-redact 08_debugging.js
level=info msg="Request:\nPOST /api/pizza HTTP/1.1\nHost: localhost:3344\nUser-Agent: Grafana k6/2.4.0\nContent-Length: 43\nAuthorization: ***REDACTED***\nContent-Type: application/json\nAcc
level=info msg="Response:\nHTTP/1.1 400 Bad Request\nContent-Length: 65\nContent-Type: application/json\nDate: Wed, 18 Nov 2026 19:25:59 GMT\nVary: Origin\n\n{\"error\":\"invalid character '
```

### 4.8 --console-output

```
$ k6 run -q --console-output /tmp/a2debug.log 08_debugging.js >/dev/null; sed -e "s/time=\"[^\"]*\" //" /tmp/a2debug.log
level=error msg="pizza request failed: 400 {\"error\":\"invalid character 'm' looking for beginning of value\"}\n"
level=info msg="fixed request: 200, pizza \"The Blue Hawaii\""
level=error msg="pizza request failed: 400 {\"error\":\"invalid character 'm' looking for beginning of value\"}\n"
level=info msg="fixed request: 200, pizza \"The Huge Carbonara\""
level=error msg="pizza request failed: 400 {\"error\":\"invalid character 'm' looking for beginning of value\"}\n"
level=info msg="fixed request: 200, pizza \"The Giant Siciliana\""
exit code: 0
```

### 4.9 both scenarios

```
$ k6 run --no-color 09_once_and_scenario.js
     scenarios: (100.00%) 2 scenarios, 5 max VUs, 40s max duration (incl. graceful stop):
              * browse: 3 looping VUs for 10s (exec: browse, gracefulStop: 30s)
              * order: 2 looping VUs for 10s (exec: order, gracefulStop: 30s)
ran 50 iterations and sent 50 requests
exit code: 0
```

### 4.9 --scenario order

```
$ k6 run --no-color --scenario order 09_once_and_scenario.js
     scenarios: (100.00%) 1 scenario, 2 max VUs, 40s max duration (incl. graceful stop):
              * order: 2 looping VUs for 10s (exec: order, gracefulStop: 30s)
ran 20 iterations and sent 20 requests
exit code: 0
```

### 4.9 a scenario name that does not exist

```
$ k6 run -q --scenario nope 09_once_and_scenario.js
level=error msg="scenario \"nope\" not found; available scenarios: browse, order"
exit code: 104
```

### 4.9 --once with two scenarios

```
$ k6 run -q --once 09_once_and_scenario.js
level=error msg="--once can run only with a single scenario, but got: browse, order"
exit code: 104
```

### 4.9 --once --scenario order

```
$ k6 run --no-color --once --scenario order 09_once_and_scenario.js
     scenarios: (100.00%) 1 scenario, 1 max VUs, 10m30s max duration (incl. graceful stop):
              * order: 1 iterations shared among 1 VUs (maxDuration: 10m0s, exec: order, gracefulStop: 30s)
ran 1 iterations and sent 1 requests
exit code: 0
```

### 4.10 TypeScript, no build

```
$ k6 run -q --no-color 10_typescript.ts
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 30      5.61365/s
    checks_succeeded...: 100.00% 30 out of 30
    checks_failed......: 0.00%   0 out of 30
    ✓ status is 200
    ✓ pizza is vegetarian
    ✓ pizza has a name
exit code: 0
```

### assignment solution, --once

```
$ k6 run -q --no-color --once solution.js
    ✓ 'rate>0.99' rate=100.00%
    ✓ status is 200
    ✓ content type is JSON
    ✓ pizza has a name
    ✓ pizza is vegetarian
    ✓ calories is above 0
    ✓ every ingredient is vegetarian
    iterations.....................: 1     0.334731/s
exit code: 0
```

### assignment solution, full run

```
$ k6 run -q --no-color solution.js
    ✓ 'rate>0.99' rate=100.00%
    ✓ status is 200
    ✓ content type is JSON
    ✓ pizza has a name
    ✓ pizza is vegetarian
    ✓ calories is above 0
    ✓ every ingredient is vegetarian
    http_reqs......................: 25     1.506244/s
    iterations.....................: 24     1.445994/s
exit code: 0
```

### assignment solution, application not reachable

```
$ k6 run -q -e BASE_URL=http://localhost:9 solution.js
level=warning msg="Request Failed" error="Get \"http://localhost:9/ready\": dial tcp 127.0.0.1:9: connect: connection refused"
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 0     0/s
    checks_succeeded...: 0.00% 0 out of 0
    checks_failed......: 0.00% 0 out of 0
    HTTP
    http_req_duration...: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
    http_req_failed.....: 100.00% 1 out of 1
    http_reqs...........: 1       1052.0203/s
    NETWORK
    data_received.......: 0 B     0 B/s
    data_sent...........: 0 B     0 B/s
level=error msg="test aborted: QuickPizza is not ready at http://localhost:9 (status 0)"
exit code: 108
```

## Type check for 4.10 (fresh ubuntu:24.04 container, Node 26.13.1, TypeScript 7.0.2, @types/k6 2.3.1)

```
$ npx tsc --noEmit && echo TYPECHECK_OK
TYPECHECK_OK
$ sed -i 's/duration: .5s./durration: "5s"/' 10_typescript.ts && npx tsc --noEmit
10_typescript.ts(20,3): error TS2561: Object literal may only specify known properties, but 'durration' does not exist in type 'Options'. Did you mean to write 'duration'?
$ k6 run --once 10_typescript.ts 2>&1 | grep -E "error|iterations\."
level=warning msg="There were unknown fields in the options exported in the script" error="json: unknown field \"durration\""
    iterations.....................: 1     0.969262/s
```

## The shared instance under other agents' load (why 3344 was used)

First attempt at 4.9 against the shared QuickPizza on 3333 while other tests were hitting it:

```
$ k6 run 09_once_and_scenario.js
    ✓ browse: status 200
    ✗ order: status 200
      ↳  25% — ✓ 2 / ✗ 6
$ docker logs --since 20s quickpizza 2>&1 | grep -c .
24649
$ uptime
 18:59:39 up 13 min, 11 users,  load average: 23.80, 13.66, 6.29
```

## Lane 3 re-run (2026-11-19, lane 3 box `i-0xxxxxxxxxxxxxxxx`, k6 v2.4.0, own QuickPizza on 3333)

Changes by lane 3: lesson numbers removed from the file header lines (visible on camera); "Section N" references in
comments replaced by section names (the course was renumbered); `tsconfig.json`, `package.json` (typescript 7.0.2,
@types/k6 2.3.1) and `10b_options_typo.ts` added to `final/` (copied into `start/`) so the TypeScript lesson can show the
type check in the start folder. All ten files re-run; the numbers match the runs above within run-to-run noise:
`iterations=50 http_reqs=50 rate=5.0/s vus_max=5`; `iterations=20 ...`; precedence vus=2 / 2 + userAgent from the file /
3 / 4; 4.4 `http_req_failed 40.00% 2 out of 5`; 4.6 80 % checks exit 0, then exit 99; 4.7 `think=random http_reqs=30
rate=2.3/s` and `think=none http_reqs=62944 rate=6293.4/s`.

### abort in setup, teardown does not run

```
$ k6 run -q -e BASE_URL=http://localhost:9 01_lifecycle.js
level=warning msg="Request Failed" error="Get \"http://localhost:9/ready\": dial tcp 127.0.0.1:9: connect: connection refused"
level=error msg="test aborted: QuickPizza is not ready at http://localhost:9 (status 0)"
exit 108          (no "teardown:" line)
```

### TypeScript: k6 warns, tsc stops (in start/, after `npm install`)

```
$ npx tsc --noEmit
10b_options_typo.ts(9,3): error TS2561: Object literal may only specify known properties, but 'durration' does not exist in type 'Options'. Did you mean to write 'duration'?
tsc exit 1
$ k6 run -q --once 10b_options_typo.ts
level=warning msg="There were unknown fields in the options exported in the script" error="json: unknown field \"durration\""
level=warning msg="--once overrode vus in \"script\" configuration"
    iterations.....................: 1     442.14568/s
```

### --http-debug=full --http-debug-redact in an interactive terminal (real line breaks)

```
INFO[0000] Request:
POST /api/pizza HTTP/1.1
Host: localhost:3333
User-Agent: Grafana k6/2.4.0
Content-Length: 43
Authorization: ***REDACTED***
Content-Type: application/json
Accept-Encoding: gzip

maxNumberOfToppings=3&mustBeVegetarian=true  group= iter=0 request_id=... scenario=default source=http-debug vu=1
```
