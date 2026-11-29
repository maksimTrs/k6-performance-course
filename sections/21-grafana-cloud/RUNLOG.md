# Section 21 run log

Build box: Ubuntu 24.04, k6 v2.4.0 (commit dd9395906d), Docker 29.10.0, Compose v5.7.2. Date: 2026-11-18.
Output is real, cut to the lines that matter and to 190 columns.

**No Grafana Cloud account was used.** The box has no token. This log shows what can be proven without one.

## Command help (k6 v2.4.0)

```
$ k6 cloud --help | sed -n '/Available Commands/,/^$/p'
Available Commands:
  load-zone   Work with Grafana Cloud k6 load zones
  login       Authenticate with Grafana Cloud
  project     Work with Grafana Cloud k6 projects
  run         Run a test in Grafana Cloud
  test        Work with Grafana Cloud k6 tests
  upload      Upload a test to Grafana Cloud
```

```
$ k6 cloud login --help | sed -n '/^Flags/,/^$/p'
Flags:
  -h, --help           help for login
  -r, --reset          reset stored token and stack info
  -s, --show           display saved token, stack info and exit
      --stack string   specify the stack (URL or slug) where commands will run by default
  -t, --token token    specify token to use
```

```
$ k6 cloud run --help | grep -E 'local-execution|no-archive-upload|no-cloud-logs|exit-on-running|show-logs'
      --local-execution                     executes the test locally instead of in the cloud
      --no-archive-upload                   only when using the local-execution mode, don't upload the test
      --no-cloud-logs                       only when using the local-execution mode, don't push logs to the cloud
      --exit-on-running                     exits when test reaches the running status
      --show-logs                           enable showing of logs when a test is executed in the cloud (default true)
```

```
$ k6 cloud project list --help ; k6 cloud test list --help ; k6 cloud load-zone list --help   (flags)
project list:   --json   output project list in JSON format
test list:      --json   output test list in JSON format
                --project-id int   ID of the project to list tests for; defaults to the configured project
load-zone list: --json   output load zone list in JSON format
```

```
$ k6 cloud login -s
  token: <not set>
  stack-id: <not set>
  stack-url: <not set>
  default-project-id: <not set>
```

```
$ k6 cloud project list ; echo $?
level=error msg="Listing cloud projects requires auth settings: access token not configured.\nRun `k6 cloud login` to authenticate, ..."
255
```

Environment variable names were read from the binary (`strings $(which k6) | grep K6_CLOUD_`): `K6_CLOUD_TOKEN`, `K6_CLOUD_STACK_ID`, `K6_CLOUD_STACK_URL`, `K6_CLOUD_PROJECT_ID`, `K6_CLOUD_NAME` are all present.

## 21.2 cloud run and load zones (dry)

```
$ k6 inspect -e BASE_URL=... 02_cloud_run_load_zones.js (cloud + stages) ; k6 run (no BASE_URL) ; k6 archive -e BASE_URL=... ; k6 run -e BASE_URL=http://localhost:3333 --stage 5s:3 ; k6 cloud run (not logged in)
{"distribution": {"europe": {"loadZone": "amazon:ie:dublin", "percent": 50}, "usEast": {"loadZone": "amazon:us:ashburn", "percent": 50}}, "name": "k6 course - load zones", "projectID": null}
[{'duration': '30s', 'target': 10}, {'duration': '1m0s', 'target': 10}, {'duration': '10s', 'target': 0}]
time="2026-11-18T19:23:21Z" level=error msg="Error: Set the target: k6 cloud run -e BASE_URL=https://your-app.example <script>\n\tat file:///home/ubuntu/k6c/a8/repo/sections/21-grafana-cloud/final/02_
no BASE_URL exit 107
archive env: {'BASE_URL': 'https://example.invalid'}
archive cloud: {'distribution': {'europe': {'loadZone': 'amazon:ie:dublin', 'percent': 50}, 'usEast': {'loadZone': 'amazon:us:ashburn', 'percent': 50}}, 'name': 'k6 course - load zones', 'projectID': None}
    ✓ 'p(95)<800' p(95)=711.65µs
    ✓ 'rate<0.01' rate=0.00%
    ✓ home is 200
    http_req_duration..............: avg=537.27µs min=370.27µs med=518.07µs max=732.24µs p(90)=691.06µs p(95)=711.65µs
    http_req_failed................: 0.00% 0 out of 8
02 local exit 0
time="2026-11-18T19:23:27Z" level=error msg="Running cloud tests requires auth settings: access token not configured.\nRun `k6 cloud login` to authenticate, or check the docs for other options at https://grafana.com/docs
cloud run without login exit 255
```

(This log was taken before `projectID` was changed to be left out when `K6_PROJECT_ID` is not set; see 21.3 for the current form.)

## 21.3 local execution (dry)

```
$ k6 inspect -e K6_PROJECT_ID=1234 03_local_execution.js ; k6 inspect 03_local_execution.js ; DURATION=8s k6 run -q 03_local_execution.js ; k6 cloud run --local-execution (not logged in)
{'name': 'k6 course - local execution', 'projectID': 1234}
{'name': 'k6 course - local execution'}
time="2026-11-18T19:23:52Z" level=info msg="local execution finished: load came from this machine, results are in Grafana Cloud" source=console
    ✓ 'p(95)<500' p(95)=112.46ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes is 200
    ✓ pizza is 200
    http_req_duration..............: avg=39.57ms min=372.86µs med=19.43ms max=119.38ms p(90)=109.28ms p(95)=112.46ms
    http_req_failed................: 0.00% 0 out of 80
03 exit 0
time="2026-11-18T19:23:52Z" level=error msg="Running cloud tests requires auth settings: access token not configured.\nRun `k6 cloud login` to authenticate, or 
03 cloud without login exit 255
```

## 21.4 projects and tests (guard path)

```
$ ./04_projects_and_tests.sh
Not logged in. Run 'k6 cloud login' first (lesson 21.1).
04 exit 2
```

## 21.5 report tour (dry)

```
$ k6 run -q 05_report_tour.js     (first version, two thresholds crossed; `checks` limit then lowered to 0.5)
  █ THRESHOLDS 
    ✗ 'rate>0.9' rate=73.27%
    ✗ 'p(95)<100' p(95)=302.4ms
    ✓ 'rate<0.05' rate=0.00%
  █ TOTAL RESULTS 
    ✓ quotes is 200
    ✓ pizza is 200
    ✗ pizza is light (under 500 kcal per slice)
      ↳  19% — ✓ 46 / ✗ 186
    pizza_calories_per_slice.......: avg=593.857759 min=300      med=575      max=950      p(90)=775      p(95)=825    
time="2026-11-18T19:24:38Z" level=error msg="thresholds on metrics 'checks, http_req_duration{name:slow_report}' have been crossed"
05 exit 99
```

```
$ k6 run -q 05_report_tour.js     (current version)
    ✗ 'p(95)<100' p(95)=301.34ms
    ✗ pizza is light (under 500 kcal per slice)
      ↳  17% — ✓ 42 / ✗ 192
level=error msg="thresholds on metrics 'http_req_duration{name:slow_report}' have been crossed"
05 exit 99
```

## 21.6 best-practice warnings (the cause, measured locally)

```
$ k6 run -e MODE=<bad|good|template> --out json=<mode>.json 06_best_practice_warnings.js ; ./06_count_urls.sh bad.json good.json template.json
MODE=bad exit 0
MODE=good exit 0
MODE=template exit 0
/tmp/a8_bad.json: 620 distinct request names in http_req_duration
/tmp/a8_good.json: 1 distinct request names in http_req_duration
/tmp/a8_template.json: 1 distinct request names in http_req_duration
{"metric":"http_req_duration","type":"Point","data":{"time":"2026-11-18T19:24:58.860054008Z","value":0.394993,"tags":{"expected_response":"true","group":"","method":"GET","name":"${}/api/bytes/${}","proto":"HTTP/1.1","scenario":"default","status":"200","url":"${}/api/bytes/${}"}}}
```

## 21.7 VU hour estimate

```
$ python3 07_vuh_estimate.py ; python3 07_vuh_estimate.py --included-vuh 500 --price-per-vuh 0.15   (the two numbers are EXAMPLE inputs, not prices)
test                              VUs   min  runs  VUh/month
smoke on pull requests              2     1   200        6.7
nightly load test                  20    13    30      130.0
weekly soak test                   15   247     4      247.0
stress test before a release      120     7     2       28.0
total                                                  411.7

included: 500 VUh, over the allowance: 0.0 VUh
extra cost at 0.15 per VUh: 0.00 per month
```

## Assignment solution (dry)

```
$ k6 run -q -e DURATION=8s sections/21-grafana-cloud/assignments/solution/cloud_smoke.js
    ✓ 'p(95)<500' p(95)=103.8ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ quotes is 200
    ✓ pizza is 200
exit 0
```

## Facts checked against the Grafana docs (fetched 2026-11-18)

- `k6 cloud login --token <token> --stack <url or slug>`; stack is required for cloud commands in k6 v2; `K6_CLOUD_STACK_ID` as the environment form; `stackID` also exists as `options.cloud.stackID` ("available in k6 v1.6.0 and later").
- `options.cloud`: `name`, `projectID`, `stackID`, `distribution` with `loadZone` codes such as `amazon:us:ashburn` and `amazon:ie:dublin`.
- Personal API token vs Grafana Stack API token (the stack token is the one for CI; with it the project must be set).
- Billing: `VUh = maximum VUs * test duration in minutes / 60`; local execution ("cloud streaming") also counts toward VUh.
- The result analysis feature is now documented as **Cloud Insights** (the page title is "Get Cloud Insights"), not "Performance insights".

## Lane 11 changes (2026-11-18)

- `07_vuh_estimate.py`: the Grafana Cloud pricing docs (performance testing, "Fractional VUH v2") say execution time is
  rounded up to the next minute and "The minimum cost for a test is 1 VUH". The script now applies both (`MIN_VUH = 1`,
  `math.ceil(minutes)`). The smoke row changes from 6.7 to 200 VUh/month: the minimum dominates small, frequent tests.

```
$ python3 07_vuh_estimate.py      (Mac, Python 3; pure arithmetic)
test                              VUs   min  runs  VUh/month
smoke on pull requests              2     1   200      200.0
nightly load test                  20    13    30      130.0
weekly soak test                   15   247     4      247.0
stress test before a release      120     7     2       28.0
total                                                  605.0
```

- `06_best_practice_warnings.js`: the current Cloud Insights reference lists no "too many URLs" audit; the high-cardinality
  tag case is the Best Practice audit "Metric Tags" (`metric-tags`). Comments updated.
- Lesson numbers removed from file headers and comments (on-camera rule).
