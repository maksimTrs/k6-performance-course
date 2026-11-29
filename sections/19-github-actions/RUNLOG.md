# Section 19 run log

Build box: Ubuntu 24.04, k6 v2.4.0 (commit dd9395906d), Docker 29.10.0, Compose v5.7.2. Date: 2026-11-18.
Output is real, cut to the lines that matter and to 190 columns.

Tools: `actionlint` 1.7.12 (with shellcheck), `act` 0.2.98, runner image `catthehacker/ubuntu:act-latest`.
The repo copy on the box was a git repo with the workflows installed to `.github/workflows/` by `ci/github/install_workflows.sh`.
act runs the job container on the host network, so the app was published on port 3341 (`--var QP_PORT=3341`) to stay clear of the shared QuickPizza on 3333.

## Lint

```
$ actionlint .github/workflows/*.yml sections/19-github-actions/assignments/solution/*.yml ; echo $?
0
```

## 19.1 First workflow

```
$ act workflow_dispatch -W .github/workflows/k6-01-first-workflow.yml
[k6 01 first workflow/verify-scripts] ⭐ Run Set up job
[k6 01 first workflow/verify-scripts]   ✅  Success - Set up job
[k6 01 first workflow/verify-scripts] ⭐ Run Main Check out the repository
[k6 01 first workflow/verify-scripts]   ✅  Success - Main Check out the repository [54.178323ms]
[k6 01 first workflow/verify-scripts] ⭐ Run Main Install k6
[k6 01 first workflow/verify-scripts]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 01 first workflow/verify-scripts]   ✅  Success - Main Install k6 [829.888273ms]
[k6 01 first workflow/verify-scripts] ⭐ Run Main Show the k6 version
[k6 01 first workflow/verify-scripts]   | k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)
[k6 01 first workflow/verify-scripts]   ✅  Success - Main Show the k6 version [90.477883ms]
[k6 01 first workflow/verify-scripts] ⭐ Run Main Verify every test script
[k6 01 first workflow/verify-scripts]   | 🧪 Found 4 valid k6 tests out of total 4 test files.
[k6 01 first workflow/verify-scripts]   | 🔍 Only verifying scripts. Skipping test execution
[k6 01 first workflow/verify-scripts]   ✅  Success - Main Verify every test script [276.389188ms]
[k6 01 first workflow/verify-scripts] ⭐ Run Complete job
[k6 01 first workflow/verify-scripts]   ✅  Success - Complete job
[k6 01 first workflow/verify-scripts] 🏁  Job succeeded
```

## 19.2 Start the app, smoke test, tear down

```
$ act workflow_dispatch -W .github/workflows/k6-02-smoke.yml --var QP_PORT=3341
[k6 02 smoke test/smoke] ⭐ Run Set up job
[k6 02 smoke test/smoke]   ✅  Success - Set up job
[k6 02 smoke test/smoke] ⭐ Run Main Check out the repository
[k6 02 smoke test/smoke]   ✅  Success - Main Check out the repository [54.326123ms]
[k6 02 smoke test/smoke] ⭐ Run Main Install k6
[k6 02 smoke test/smoke]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 02 smoke test/smoke]   ✅  Success - Main Install k6 [895.085412ms]
[k6 02 smoke test/smoke] ⭐ Run Main Start the app
[k6 02 smoke test/smoke]   ✅  Success - Main Start the app [521.524845ms]
[k6 02 smoke test/smoke] ⭐ Run Main Wait until the app is ready
[k6 02 smoke test/smoke]   | ready after 1s: http://localhost:3341/ready
[k6 02 smoke test/smoke]   ✅  Success - Main Wait until the app is ready [109.768124ms]
[k6 02 smoke test/smoke] ⭐ Run Main Create the results folder
[k6 02 smoke test/smoke]   ✅  Success - Main Create the results folder [95.818971ms]
[k6 02 smoke test/smoke] ⭐ Run Main Run the smoke test
[k6 02 smoke test/smoke]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 02 smoke test/smoke]   |    ✓ checks.........................: 100.00% ✓ 216       ✗ 0  
[k6 02 smoke test/smoke]   |    ✓ http_req_duration..............: avg=23.72ms  min=415.51µs med=1.34ms   max=114.59ms p(90)=90.05ms  p(95)=102.16ms
[k6 02 smoke test/smoke]   |    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 162
[k6 02 smoke test/smoke]   | ✅ Test passed
[k6 02 smoke test/smoke]   ✅  Success - Main Run the smoke test [15.939186795s]
[k6 02 smoke test/smoke] ⭐ Run Main Save the app log
[k6 02 smoke test/smoke]   ✅  Success - Main Save the app log [361.69936ms]
[k6 02 smoke test/smoke] ⭐ Run Main Stop the app
[k6 02 smoke test/smoke]   ✅  Success - Main Stop the app [932.526267ms]
[k6 02 smoke test/smoke] ⭐ Run Complete job
[k6 02 smoke test/smoke]   ✅  Success - Complete job
[k6 02 smoke test/smoke] 🏁  Job succeeded
```

## 19.3 Failing the pull request on a threshold

```
$ act pull_request -W .github/workflows/k6-03-pr-gate.yml --var QP_PORT=3341     (green, act exit 0)
[k6 03 pull request gate/performance-gate] ⭐ Run Set up job
[k6 03 pull request gate/performance-gate]   ✅  Success - Set up job
[k6 03 pull request gate/performance-gate] ⭐ Run Main Check out the repository
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Check out the repository [46.50253ms]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Install k6
[k6 03 pull request gate/performance-gate]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Install k6 [944.865116ms]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Start the app and wait for it
[k6 03 pull request gate/performance-gate]   | ready after 2s: http://localhost:3341/ready
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Start the app and wait for it [1.534117848s]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Run the smoke test (the gate)
[k6 03 pull request gate/performance-gate]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 03 pull request gate/performance-gate]   |    ✓ checks.........................: 100.00% ✓ 216       ✗ 0  
[k6 03 pull request gate/performance-gate]   |    ✓ http_req_duration..............: avg=22.8ms  min=343µs    med=743.12µs max=103.68ms p(90)=90.05ms  p(95)=94.75ms 
```

```
$ act pull_request -W .github/workflows/k6-03-pr-gate.yml --var QP_PORT=3341 --var K6_INJECT_DELAY=0.8     (red, act exit 1)
[k6 03 pull request gate/performance-gate] ⭐ Run Set up job
[k6 03 pull request gate/performance-gate]   ✅  Success - Set up job
[k6 03 pull request gate/performance-gate] ⭐ Run Main Check out the repository
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Check out the repository [44.62272ms]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Install k6
[k6 03 pull request gate/performance-gate]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Install k6 [804.234308ms]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Start the app and wait for it
[k6 03 pull request gate/performance-gate]   | ready after 2s: http://localhost:3341/ready
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Start the app and wait for it [1.549472415s]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Run the smoke test (the gate)
[k6 03 pull request gate/performance-gate]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 03 pull request gate/performance-gate]   |    ✓ checks.........................: 100.00% ✓ 92       ✗ 0  
[k6 03 pull request gate/performance-gate]   |    ✗ http_req_duration..............: avg=214.53ms min=484.31µs med=5.25ms  max=804.56ms p(90)=801.52ms p(95)=802.12ms
[k6 03 pull request gate/performance-gate]   |    ✓ http_req_failed................: 0.00%   ✓ 0        ✗ 92 
[k6 03 pull request gate/performance-gate]   | 🚨 time="2026-11-18T19:11:39Z" level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
[k6 03 pull request gate/performance-gate]   | 🚨 Test failed with code: 99 and signal: null
[k6 03 pull request gate/performance-gate]   ❌  Failure - Main Run the smoke test (the gate) [16.570087864s]
[k6 03 pull request gate/performance-gate] ⭐ Run Main Explain the failure
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Explain the failure [204.037757ms]
A k6 threshold was crossed, or the test could not run. Details:
| requests | req/s | p95 (ms) | avg (ms) | max (ms) | error rate | checks |
[k6 03 pull request gate/performance-gate] ⭐ Run Main Stop the app
[k6 03 pull request gate/performance-gate]   ✅  Success - Main Stop the app [4.202333784s]
[k6 03 pull request gate/performance-gate] ⭐ Run Complete job
[k6 03 pull request gate/performance-gate]   ✅  Success - Complete job
[k6 03 pull request gate/performance-gate] 🏁  Job failed
```

## 19.4 Report as artifact and PR comment

With the workflow as written (`actions/upload-artifact@v7`) the upload step fails under act, because act's built-in artifact server does not know a field the v7 client sends:

```
$ act pull_request -W .github/workflows/k6-04-report.yml --var QP_PORT=3341 --artifact-server-path ~/k6c/a8/artifacts     (act exit 1)
[k6 04 report/smoke-with-report] ⭐ Run Main Run the smoke test
[k6 04 report/smoke-with-report]   | ✅ Test passed
[k6 04 report/smoke-with-report]   ✅  Success - Main Run the smoke test [15.956201391s]
[k6 04 report/smoke-with-report] ⭐ Run Main Upload the report
time="2026-11-18T19:12:23Z" level=error msg="Error decode request body: proto: (line 1:139): unknown field \"mime_type\""
time="2026-11-18T19:12:31Z" level=error msg="Error decode request body: proto: (line 1:139): unknown field \"mime_type\""
time="2026-11-18T19:12:45Z" level=error msg="Error decode request body: proto: (line 1:139): unknown field \"mime_type\""
time="2026-11-18T19:13:10Z" level=error msg="Error decode request body: proto: (line 1:139): unknown field \"mime_type\""
time="2026-11-18T19:13:44Z" level=error msg="Error decode request body: proto: (line 1:139): unknown field \"mime_type\""
[k6 04 report/smoke-with-report]   ❗  ::error::Failed to CreateArtifact: Failed to make request after 5 attempts: Unexpected end of JSON input
[k6 04 report/smoke-with-report]   ❌  Failure - Main Upload the report [1m22.042040368s]
[k6 04 report/smoke-with-report] ⭐ Run Main Add the table to the run page
```

Same workflow with only that one line changed to `@v4` (throwaway copy, not committed): everything passes and the zip is stored.

```
$ act pull_request -W .github/workflows/zz-k6-04-report-v4.yml --var QP_PORT=3341 --artifact-server-path ~/k6c/a8/artifacts     (act exit 0)
[k6 04 report/smoke-with-report] ⭐ Run Set up job
[k6 04 report/smoke-with-report]   ✅  Success - Set up job
[k6 04 report/smoke-with-report] ⭐ Run Main Check out the repository
[k6 04 report/smoke-with-report]   ✅  Success - Main Check out the repository [41.504319ms]
[k6 04 report/smoke-with-report] ⭐ Run Main Install k6
[k6 04 report/smoke-with-report]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 04 report/smoke-with-report]   ✅  Success - Main Install k6 [733.187241ms]
[k6 04 report/smoke-with-report] ⭐ Run Main Start the app and wait for it
[k6 04 report/smoke-with-report]   | ready after 2s: http://localhost:3341/ready
[k6 04 report/smoke-with-report]   ✅  Success - Main Start the app and wait for it [1.678823529s]
[k6 04 report/smoke-with-report] ⭐ Run Main Run the smoke test
[k6 04 report/smoke-with-report]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 04 report/smoke-with-report]   |    ✓ checks.........................: 100.00% ✓ 216       ✗ 0  
[k6 04 report/smoke-with-report]   |    ✓ http_req_duration..............: avg=19.86ms  min=211.04µs med=602.89µs max=105.08ms p(90)=82.54ms  p(95)=91.25ms 
[k6 04 report/smoke-with-report]   |    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 162
[k6 04 report/smoke-with-report]   | ✅ Test passed
[k6 04 report/smoke-with-report]   ✅  Success - Main Run the smoke test [15.539836667s]
[k6 04 report/smoke-with-report] ⭐ Run Main Upload the report
[k6 04 report/smoke-with-report]   | Uploaded bytes 69335
[k6 04 report/smoke-with-report]   | Finalizing artifact upload
[k6 04 report/smoke-with-report]   ✅  Success - Main Upload the report [446.765206ms]
[k6 04 report/smoke-with-report] ⭐ Run Main Add the table to the run page
[k6 04 report/smoke-with-report]   ✅  Success - Main Add the table to the run page [76.217212ms]
| requests | req/s | p95 (ms) | avg (ms) | max (ms) | error rate | checks |
[k6 04 report/smoke-with-report] ⭐ Run Main Stop the app
[k6 04 report/smoke-with-report]   ✅  Success - Main Stop the app [468.319834ms]
[k6 04 report/smoke-with-report] ⭐ Run Complete job
[k6 04 report/smoke-with-report]   ✅  Success - Complete job
[k6 04 report/smoke-with-report] 🏁  Job succeeded
```

Artifacts stored by act: `artifacts/1/k6-report-1/k6-report-1.zip`, `k6-nightly-1.zip`, `k6-browser-1.zip`.
The step "Comment on the pull request" did not run (its `if` needs a real pull request from the same repository). NOT proven.

## 19.5 Secrets and environments

```
$ act workflow_dispatch -W .github/workflows/k6-05-secrets.yml --var BASE_URL=http://localhost:3333 -s QP_USER=default -s QP_PASSWORD=12345678     (act exit 0)
[k6 05 secrets and environments/login-test] ⭐ Run Set up job
[k6 05 secrets and environments/login-test]   ✅  Success - Set up job
[k6 05 secrets and environments/login-test] ⭐ Run Main Check out the repository
[k6 05 secrets and environments/login-test]   ✅  Success - Main Check out the repository [44.318422ms]
[k6 05 secrets and environments/login-test] ⭐ Run Main Install k6
[k6 05 secrets and environments/login-test]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 05 secrets and environments/login-test]   ✅  Success - Main Install k6 [1.059032699s]
[k6 05 secrets and environments/login-test] ⭐ Run Main Check that the settings exist
[k6 05 secrets and environments/login-test]   ✅  Success - Main Check that the settings exist [174.43137ms]
[k6 05 secrets and environments/login-test] ⭐ Run Main Run the login test
[k6 05 secrets and environments/login-test]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 05 secrets and environments/login-test]   |    ✓ checks.........................: 100.00% ✓ 15         ✗ 0 
[k6 05 secrets and environments/login-test]   |    ✓ http_req_failed................: 0.00%   ✓ 0          ✗ 10
[k6 05 secrets and environments/login-test]   | ✅ Test passed
[k6 05 secrets and environments/login-test]   ✅  Success - Main Run the login test [702.8907ms]
[k6 05 secrets and environments/login-test] ⭐ Run Complete job
[k6 05 secrets and environments/login-test]   ✅  Success - Complete job
[k6 05 secrets and environments/login-test] 🏁  Job succeeded
```

The secret values are masked in the log; even the word `default` in k6's own output became `***`:

```
$ grep '\*\*\*' act_05.txt | head -3
[k6 05 secrets and environments/login-test]   |               * ***: 5 iterations shared among 1 VUs (maxDuration: 10m0s, gracefulStop: 30s)
[k6 05 secrets and environments/login-test]   | *** ✓ [ 100% ] 1 VUs  00m00.0s/10m0s  5/5 shared iters
```

```
$ same command without the two -s flags     (act exit 1)
[k6 05 secrets and environments/login-test]   ❗  ::error::QP_USER is not set for this environment
[k6 05 secrets and environments/login-test]   ❗  ::error::QP_PASSWORD is not set for this environment
[k6 05 secrets and environments/login-test]   ❌  Failure - Main Check that the settings exist [177.923554ms]
[k6 05 secrets and environments/login-test] 🏁  Job failed
```

## 19.6 Nightly load test

```
$ act workflow_dispatch -W .github/workflows/zz-k6-06-nightly-v4.yml --var QP_PORT=3341 --input time_scale=0.03     (upload-artifact@v4 copy, act exit 0)
[k6 06 nightly load test/load] ⭐ Run Set up job
[k6 06 nightly load test/load]   ✅  Success - Set up job
[k6 06 nightly load test/load] ⭐ Run Main Check out the repository
[k6 06 nightly load test/load]   ✅  Success - Main Check out the repository [42.351542ms]
[k6 06 nightly load test/load] ⭐ Run Main Install k6
[k6 06 nightly load test/load]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 06 nightly load test/load]   ✅  Success - Main Install k6 [785.805086ms]
[k6 06 nightly load test/load] ⭐ Run Main Start the app and wait for it
[k6 06 nightly load test/load]   | ready after 2s: http://localhost:3341/ready
[k6 06 nightly load test/load]   ✅  Success - Main Start the app and wait for it [1.500659619s]
[k6 06 nightly load test/load] ⭐ Run Main Run the load test
[k6 06 nightly load test/load]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 06 nightly load test/load]   |    ✓ http_req_duration..............: avg=31.1ms  min=321.42µs med=7.04ms  max=116.82ms p(90)=89.33ms  p(95)=101.29ms
[k6 06 nightly load test/load]   |    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 810 
[k6 06 nightly load test/load]   | ✅ Test passed
[k6 06 nightly load test/load]   ✅  Success - Main Run the load test [25.168912457s]
[k6 06 nightly load test/load] ⭐ Run Main Upload the report
[k6 06 nightly load test/load]   | Uploaded bytes 67591
[k6 06 nightly load test/load]   | Finalizing artifact upload
[k6 06 nightly load test/load]   ✅  Success - Main Upload the report [692.762727ms]
[k6 06 nightly load test/load] ⭐ Run Main Add the table to the run page
[k6 06 nightly load test/load]   ✅  Success - Main Add the table to the run page [140.027746ms]
| requests | req/s | p95 (ms) | avg (ms) | max (ms) | error rate | checks |
[k6 06 nightly load test/load] ⭐ Run Main Stop the app
[k6 06 nightly load test/load]   ✅  Success - Main Stop the app [715.023575ms]
[k6 06 nightly load test/load] ⭐ Run Complete job
[k6 06 nightly load test/load]   ✅  Success - Complete job
[k6 06 nightly load test/load] 🏁  Job succeeded
```

## 19.7 Baseline comparison

First attempt found a real bug: the save step cached `results/summary.json` and the restore step asked for `baseline/summary.json`. A cache is matched by key AND path, so the restore never hit and the job always used the committed fallback. Fixed (both steps now use `baseline/summary.json`) and explained in the lesson file.

```
$ act push -W .github/workflows/k6-07-baseline.yml --var QP_PORT=3341     (act exit 0)
[k6 07 baseline comparison/compare] ⭐ Run Main Store the new baseline
[k6 07 baseline comparison/compare]   ✅  Success - Main Store the new baseline [71.830624ms]
[k6 07 baseline comparison/compare] ⭐ Run Main Save the baseline in the cache
[k6 07 baseline comparison/compare]   | Cache saved successfully
[k6 07 baseline comparison/compare]   | Cache saved with key: k6-baseline-smoke-34ad9f0ae9cadd54d19265955721d1f508f199a1
[k6 07 baseline comparison/compare]   ✅  Success - Main Save the baseline in the cache [563.532993ms]
[k6 07 baseline comparison/compare] 🏁  Job succeeded
```

```
$ act pull_request -W .github/workflows/k6-07-baseline.yml --var QP_PORT=3341     (act exit 0)
[k6 07 baseline comparison/compare]   | Cache restored successfully
[k6 07 baseline comparison/compare]   | Cache restored from key: k6-baseline-smoke-34ad9f0ae9cadd54d19265955721d1f508f199a1
[k6 07 baseline comparison/compare]   | ### k6 baseline comparison: no regression
[k6 07 baseline comparison/compare]   | baseline commit `34ad9f0ae9cadd54d19265955721d1f508f199a1` vs current `34ad9f0ae9cadd54d19265955721d1f508f199a1`
[k6 07 baseline comparison/compare]   | | p95 (ms) | 93.78 | 98.02 | +4.5% | ok |
[k6 07 baseline comparison/compare]   | | error rate | 0.0000 | 0.0000 | +0.0000 | ok |
### k6 baseline comparison: no regression
baseline commit `34ad9f0ae9cadd54d19265955721d1f508f199a1` vs current `34ad9f0ae9cadd54d19265955721d1f508f199a1`
| p95 (ms) | 93.78 | 98.02 | +4.5% | ok |
| error rate | 0.0000 | 0.0000 | +0.0000 | ok |
```

```
$ act pull_request ... --var K6_INJECT_DELAY=0.3     (hard thresholds pass, comparison fails, act exit 1)
[k6 07 baseline comparison/compare]   | ✅ Test passed
[k6 07 baseline comparison/compare]   | compare_baseline: regression in p95, p90, avg
[k6 07 baseline comparison/compare]   | ### k6 baseline comparison: REGRESSION
[k6 07 baseline comparison/compare]   | | p95 (ms) | 111.23 | 301.21 | +170.8% | REGRESSION |
[k6 07 baseline comparison/compare]   | | p90 (ms) | 89.44 | 301.02 | +236.6% | REGRESSION |
[k6 07 baseline comparison/compare]   | | avg (ms) | 23.15 | 89.21 | +285.4% | REGRESSION |
### k6 baseline comparison: REGRESSION
| p95 (ms) | 111.23 | 301.21 | +170.8% | REGRESSION |
```

## 19.8 Browser tests in CI

On the plain act image there is no Chrome, and the action's own install path fails:

```
$ act workflow_dispatch -W .github/workflows/k6-08-browser.yml --var QP_PORT=3341     (act exit 1)
[k6 08 browser test/browser] ⭐ Run Main Install k6 and Chrome
[k6 08 browser test/browser]   ❗  ::error::Error in checking chrome version: Error: Unable to locate executable file: google-chrome. Please verify either the file path exists or the file can be found within a directory specified b
[k6 08 browser test/browser]   | Installing browser
[k6 08 browser test/browser]   | [command]/usr/bin/sudo apt-key add /tmp/c22e1bbc-1aee-4be7-8d22-b867cf5444ad
[k6 08 browser test/browser]   | sudo: apt-key: command not found
[k6 08 browser test/browser]   ❗  ::error::The process '/usr/bin/sudo' failed with exit code 1
[k6 08 browser test/browser]   ❌  Failure - Main Install k6 and Chrome [976.118189ms]
[k6 08 browser test/browser]   ⚙  ::set-env:: K6_BROWSER_ARGS=no-sandbox
[k6 08 browser test/browser] 🏁  Job failed
```

GitHub-hosted `ubuntu-latest` runners ship with Chrome, so the action only has to find it. To mimic that, a runner image with Chrome added (`FROM catthehacker/ubuntu:act-latest` + google-chrome-stable) was used:

```
$ act workflow_dispatch -W .github/workflows/zz-k6-08-browser-v4.yml -P ubuntu-latest=a8-act-chrome:latest --var QP_PORT=3341     (act exit 0)
[k6 08 browser test/browser] ⭐ Run Set up job
[k6 08 browser test/browser]   ✅  Success - Set up job
[k6 08 browser test/browser] ⭐ Run Main Check out the repository
[k6 08 browser test/browser]   ✅  Success - Main Check out the repository [43.523133ms]
[k6 08 browser test/browser] ⭐ Run Main Install k6 and Chrome
[k6 08 browser test/browser]   | Downloading k6 version 2.4.0 from https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-linux-amd64.tar.gz for linux amd64
[k6 08 browser test/browser]   ✅  Success - Main Install k6 and Chrome [794.692433ms]
[k6 08 browser test/browser]   ⚙  ::set-env:: K6_BROWSER_ARGS=no-sandbox
[k6 08 browser test/browser] ⭐ Run Main Start the app and wait for it
[k6 08 browser test/browser]   | ready after 2s: http://localhost:3341/ready
[k6 08 browser test/browser]   ✅  Success - Main Start the app and wait for it [1.681588962s]
[k6 08 browser test/browser] ⭐ Run Main Run the browser test
[k6 08 browser test/browser]   | 🧪 Found 1 valid k6 tests out of total 1 test files.
[k6 08 browser test/browser]   |    ✓ browser_web_vital_cls.......: avg=0       min=0      med=0      max=0        p(90)=0       p(95)=0      
[k6 08 browser test/browser]   |      browser_web_vital_fcp.......: avg=164ms   min=148ms  med=160ms  max=184ms    p(90)=179.2ms p(95)=181.6ms
[k6 08 browser test/browser]   |      browser_web_vital_inp.......: avg=24ms    min=24ms   med=24ms   max=24ms     p(90)=24ms    p(95)=24ms   
[k6 08 browser test/browser]   |    ✓ browser_web_vital_lcp.......: avg=164ms   min=148ms  med=160ms  max=184ms    p(90)=179.2ms p(95)=181.6ms
[k6 08 browser test/browser]   |      browser_web_vital_ttfb......: avg=8.16ms  min=3.2ms  med=4.89ms max=16.39ms  p(90)=14.09ms p(95)=15.24ms
[k6 08 browser test/browser]   |    ✓ checks......................: 100.00% ✓ 6        ✗ 0  
[k6 08 browser test/browser]   | ✅ Test passed
[k6 08 browser test/browser]   ✅  Success - Main Run the browser test [5.540913791s]
[k6 08 browser test/browser] ⭐ Run Main Upload results and screenshots
[k6 08 browser test/browser]   | Uploaded bytes 1782
[k6 08 browser test/browser]   | Finalizing artifact upload
[k6 08 browser test/browser]   ✅  Success - Main Upload results and screenshots [603.024392ms]
[k6 08 browser test/browser] ⭐ Run Main Add the table to the run page
[k6 08 browser test/browser]   ✅  Success - Main Add the table to the run page [117.859676ms]
| requests | req/s | p95 (ms) | avg (ms) | max (ms) | error rate | checks |
| `browser_web_vital_cls` p(75)<0.1 | ok |
| `browser_web_vital_lcp` p(75)<2500 | ok |
[k6 08 browser test/browser] ⭐ Run Main Stop the app
[k6 08 browser test/browser]   ✅  Success - Main Stop the app [596.662957ms]
[k6 08 browser test/browser] ⭐ Run Complete job
[k6 08 browser test/browser]   ✅  Success - Complete job
[k6 08 browser test/browser] 🏁  Job succeeded
```

## Assignment solution

```
$ SHOP_PASSWORD='Passw0rd!' k6 run -q sections/19-github-actions/assignments/solution/slowshop_gate.js     (SlowShop on 8081)
     ✓ product list is 200
     ✓ product list has items
     ✓ product detail is 200
     ✓ login is 200
     ✓ cart add is 201
     ✓ cart is 200
   ✓ checks.........................: 100.00% ✓ 1005      ✗ 0   
   ✓ http_req_duration..............: avg=1.13ms   min=214.06µs med=777.2µs  max=5.32ms   p(90)=2.43ms   p(95)=2.65ms 
     ✓ { name:product_list }........: avg=2.44ms   min=1.54ms   med=2.4ms    max=3.52ms   p(90)=2.83ms   p(95)=2.95ms 
   ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 1006
     http_reqs......................: 1006    49.613698/s
exit 0
```

An earlier run of the same script on the box failed its thresholds (2 % errors, 4 s responses) while another agent was load testing the shared SlowShop. Red-gate demo without touching faults on the shared app (`-e P95_LIST_MS=1`) and the missing-secret path:

```
$ ... -e P95_LIST_MS=1 -e DURATION=8s ; and without SHOP_PASSWORD
     vus_max........................: 5      min=5      max=5time="2026-11-18T19:30:23Z" level=error msg="thresholds on metrics 'checks, http_req_duration, http_req_duration{name:product_list}, http_r
exit 99
   ✓ http_req_failed...........: 0.00% ✓ 0   ✗ 0time="2026-11-18T19:30:23Z" level=error msg="Error: SHOP_PASSWORD 
no password exit 107
actionlint 0
```

The workflow `k6-slowshop-gate.yml` passed actionlint only. It was not executed: SlowShop's compose file binds fixed ports (8081, 5433, 6380, 8082) that the shared instance on the box already holds.
