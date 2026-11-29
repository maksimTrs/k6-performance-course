# Section 18 run log

Build box: Ubuntu 24.04, k6 v2.4.0 (commit dd9395906d), Docker 29.10.0, Compose v5.7.2. Date: 2026-11-18.
Output is real, cut to the lines that matter and to 190 columns.

Run from `sections/18-pipeline-principles/final/` against the shared QuickPizza on port 3333.

## 18.1 Exit codes

```
$ ./01_exit_codes_run_all.sh
what happened                      exit code
---------------------------------- ---------
MODE=pass                          0
MODE=check_fail                    0
MODE=iteration_throw               0
MODE=threshold                     99
MODE=bad_threshold                 104
MODE=init_exception                107
MODE=setup_timeout                 100
MODE=setup_throw                   107
MODE=teardown_timeout              101
MODE=abort                         108
MODE=fail                          110
script file not found              255
flag k6 cannot parse               255
options that contradict            104
threshold + --no-thresholds        0
interrupted (Ctrl+C / SIGINT)      105
REST API port already in use       106
threshold, but piped to tail       0
same, with set -o pipefail         99

real	0m7.393s
user	0m0.503s
sys	0m0.215s
```

The messages k6 prints for the interesting codes:

```
$ MODE=<mode> k6 run -q --summary-mode disabled 01_exit_codes.js   (last lines)
--- MODE=threshold
time="2026-11-18T18:58:19Z" level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
--- MODE=abort
time="2026-11-18T18:58:19Z" level=error msg="test aborted: the app answered with the wrong version at stopIfAsked (file:///home/ubuntu/k6c/a8/repo/sections/18-pipeline-principles/final/01_exit_codes.js:65:40(10))"
--- MODE=fail
time="2026-11-18T18:58:19Z" level=error msg="test marked as failed: business rule broken: order total was negative"
time="2026-11-18T18:58:19Z" level=error msg="test run was marked as failed"
--- MODE=setup_timeout
time="2026-11-18T18:58:20Z" level=error msg="setup() execution timed out after 1 seconds" hint="You can increase the time limit via the setupTimeout option"
--- MODE=bad_threshold
time="2026-11-18T18:58:20Z" level=error msg="failed parsing threshold expresion's \"p(95)<<20\" right hand side; reason: strconv.ParseFloat: parsing \"<20\": invalid syntax"
--- MODE=init_exception
time="2026-11-18T18:58:20Z" level=error msg="Error: boom in the init context\n\tat file:///home/ubuntu/k6c/a8/repo/sections/18-pipeline-principles/final/01_exit_codes.js:49:9(89)\n" hint="script exception" source=stacktrace
```

Not produced: 97 (`CloudTestRunFailed`) and 98 (`CloudFailedToGetProgress`) need a real Grafana Cloud run. Without a login `k6 cloud run` exits with 255.

## 18.2 What to run where

```
$ k6 run -q -e TRIGGER=pull_request 02_what_runs_where.js ; k6 run -q -e TRIGGER=nightly -e TIME_SCALE=0.02 ... ; k6 run -q -e TRIGGER=friday ...
time="2026-11-18T18:58:27Z" level=info msg="trigger=pull_request -> test type=smoke, stages=[{\"duration\":\"20s\",\"target\":2}]" source=console
    http_req_failed
    http_req_duration..............: avg=34.51ms min=471.65µs med=21.26ms max=124.45ms p(90)=87.09ms p(95)=102.31ms
    http_req_failed................: 0.00%  0 out of 38
    iterations.....................: 19     0.934412/s
time="2026-11-18T19:40:02Z" level=info msg="trigger=nightly -> test type=load, stages=[{\"duration\":\"2s\",\"target\":20},{\"duration\":\"12s\",\"target\":20},{\"duration\":\"1s\",\"target\
    http_req_duration..............: avg=37.75ms min=356.3µs med=19.85ms max=159.1ms p(90)=100.19ms p(95)=113.9ms
    http_req_failed................: 0.00%  0 out of 524
    vus_max........................: 20     min=20       max=20
exit 0

time="2026-11-18T18:59:05Z" level=error msg="Error: Unknown TRIGGER \"friday\". Use: pull_request, nightly, weekly, release\n\tat file:///home/ubuntu/k6c/a8/repo/sections/18-pipeline-princip
exit 107
```

Note: the first scaled nightly run on the box crossed its thresholds (37 % errors, p95 3 s) because other agents were load testing the SHARED QuickPizza at that moment. The run shown above is a repeat on a quieter box. For recording, use a QuickPizza nobody else is loading.

## 18.3 Ephemeral environment

```
$ ./03_ephemeral_env.sh ; INJECT_DELAY=0.8 DURATION=8s ./03_ephemeral_env.sh
 Container k6ci-398125-quickpizza-1 Creating 
 Container k6ci-398125-quickpizza-1 Created 
 Container k6ci-398125-wait-for-app-1 Creating 
 Container k6ci-398125-wait-for-app-1 Created 
 Container k6ci-398125-quickpizza-1 Starting 
 Container k6ci-398125-quickpizza-1 Started 
 Container k6ci-398125-wait-for-app-1 Starting 
 Container k6ci-398125-wait-for-app-1 Started 
 Container k6ci-398125-wait-for-app-1 Waiting 
 Container k6ci-398125-wait-for-app-1 Exited 
 Container k6ci-398125-k6-run-ae04a21df274 Creating 
 Container k6ci-398125-k6-run-ae04a21df274 Created 
   ✓ http_req_duration..............: avg=19.82ms  min=157.18µs med=455.42µs max=106.19ms p(90)=78.71ms  p(95)=92.23ms 
   ✓ http_req_failed................: 0.00%   ✓ 0        ✗ 162
     vus_max........................: 2       min=2      max=2k6 passed
environment k6ci-398125 removed, app log kept in /home/ubuntu/k6c/a8/repo/sections/18-pipeline-principles/final/results/ephemeral/app.log
script exit: 0
leftover k6ci containers: 0
   ✗ http_req_duration..............: avg=215.91ms min=156.92µs med=7.26ms  max=801.33ms p(90)=800.94ms p(95)=801.12ms
   ✓ http_req_failed................: 0.00%   ✓ 0        ✗ 48 
     vus_max........................: 2       min=2      max=2time="2026-11-18T19:39:34Z" level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
k6 finished, but a threshold was crossed (exit code 99)
environment k6ci-399806 removed, app log kept in /home/ubuntu/k6c/a8/repo/sections/18-pipeline-principles/final/results/ephemeral/app.log
script exit: 99
app.log
junit.xml
plot.csv
summary.json
summary.md
179 results/ephemeral/app.log
```

## 18.4 Storing results and trends

```
$ mkdir -p results/history; TESTID=build-10x GIT_COMMIT=c0ffee10x DURATION=6s k6 run -q 04_store_results.js (x3); same with INJECT_DELAY=0.6 for build-104; python3 04_trend.py results/history; HISTORY_DIR=nodir ... (folder missing)
build-101 exit 0
build-102 exit 0
build-103 exit 0
   ✗ http_req_duration..............: avg=338.17ms min=18.41ms med=356.9ms  max=601.57ms p(90)=601.13ms p(95)=601.36ms p(99)=601.53ms
     vus_max........................: 2       min=2      max=2time="2026-11-18T19:03:28Z" level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
build-104 exit 99
{
  "testid": "build-101",
  "commit": "c0ffee101",
  "finished_at": "2026-11-18T19:03:08.354Z",
  "test_seconds": 6,
  "requests": 22,
  "requests_per_second": 3.58,
  "p95_ms": 96.32,
  "p99_ms": 109.13,
  "avg_ms": 53.26,
  "error_rate": 0,
  "passed": true
}testid          commit    pass     p95 ms  vs median
build-101       c0ffee101 yes       96.32      first
build-102       c0ffee102 yes      120.37       +25%
build-103       c0ffee103 yes      122.40        +2%
build-104       c0ffee104 NO       601.36      +400%

4 runs -> results/history/history.csv
finished_at,testid,commit,passed,requests_per_second,p95_ms,p99_ms,error_rate
2026-11-18T19:03:08.354Z,build-101,c0ffee101,True,3.58,96.32,109.13,0
2026-11-18T19:03:14.940Z,build-102,c0ffee102,True,3.38,120.37,125.46,0
2026-11-18T19:03:21.436Z,build-103,c0ffee103,True,3.43,122.4,124.65,0
2026-11-18T19:03:28.589Z,build-104,c0ffee104,False,3.39,601.36,601.54,0
     vus_max........................: 2       min=2      max=2time="2026-11-18T19:03:30Z" level=error msg="failed to handle the end-of-test summary" error="Could not save some summary information:\n\t- could not open 'nodir/x.json': open nodir/x.json: no such 
```

Found while running: `--summary-mode disabled` also disables `handleSummary()`, so no record is written. The lesson file says so.

## 18.5 Keeping gates from flaking

```
$ k6 run -q 05_stable_gates.js ; -e INJECT_DELAY=0.8 ; -e BREAK=1 -e DURATION=60s ; ./05_retry_once.sh ; INJECT_DELAY=0.8 ./05_retry_once.sh ; ./05_retry_once.sh <script with a syntax-level error>
    dropped_iterations
    ✓ 'count<10' count=0
    ✓ 'p(95)<500' p(95)=120.64ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ 'count>250' count=301
    ✓ pizza is 200
    dropped_iterations.............: 0      0/s
exit 0
    dropped_iterations
    ✓ 'count<10' count=0
    ✗ 'p(95)<500' p(95)=801.65ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ 'count>250' count=602
    ✓ pizza is 200
    dropped_iterations.............: 0      0/s
time="2026-11-18T19:01:17Z" level=error msg="thresholds on metrics 'http_req_duration{scenario:steady}' have been crossed"
exit 99
    ✓ 'count<10' count=0
    ✓ 'p(95)<500' p(95)=523.73µs
    ✗ 'rate<0.01' rate=100.00%
    ✗ 'count>250' count=20
    ✗ pizza is 200
      ↳  0% — ✓ 0 / ✗ 46
time="2026-11-18T19:01:23Z" level=error msg="thresholds on metrics 'http_req_failed{scenario:steady}, http_reqs{scenario:steady}' were crossed; at least one has abortOnFail enabled, stopping test prematurely"
wall 6.05s
exit 99
gate: passed on the first attempt
retry script exit 0
gate: threshold crossed, one retry in 5 seconds
gate: failed twice (exit codes 99, 99). This is a real regression.
retry script exit 99
gate: passed on the first attempt
gate: k6 exit code 107 is not a threshold failure, no retry
```

The `BREAK=1` run was planned for 65 s and stopped after 6.05 s (`abortOnFail` + `delayAbortEval: 5s`).

## Assignment solution

```
$ ./gate.sh ; INJECT_DELAY=0.8 ./gate.sh ; BASE_URL=http://localhost:1 ./gate.sh ; K6_SCRIPT=missing.js ./gate.sh ; cat results/history/runs.csv
gate: passed (p95 88.68 ms)
exit 0
gate: threshold crossed (p95 801.21 ms), one retry in 5 seconds
gate: failed twice (exit codes 99, 99), this is a real regression
exit 99
gate: threshold crossed (p95 0 ms), one retry in 5 seconds
gate: failed twice (exit codes 99, 99), this is a real regression
exit 99
gate: k6 exit code 255, the test itself is broken. No retry. See results/k6.log
exit 255
2026-11-18T19:28:47Z,local-1795030117,0,88.68
2026-11-18T19:28:58Z,local-1795030127,99,801.21
2026-11-18T19:29:15Z,local-1795030127,99,801.07
2026-11-18T19:29:25Z,local-1795030155,99,0
2026-11-18T19:29:40Z,local-1795030155,99,0
2026-11-18T19:29:40Z,local-1795030180,255,n/a
```

## Static checks

`shellcheck -S warning` on every `.sh` of this section: no findings. `tools/make_starter.py --check sections/18-pipeline-principles`: see the report.
