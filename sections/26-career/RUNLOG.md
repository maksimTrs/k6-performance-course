# Section 26 RUNLOG

Everything below was run on the build box (Ubuntu 24.04, `k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)`)
on 2026-11-18 from `~/k6c/a10/s26/`, against the shared QuickPizza on port 3333.
Console lines are shown without the timestamp and `source=console` fields.

## 26.3 JavaScript reference set: `k6 run --no-color -q <file>` in `final/03_js_for_k6/`

All twelve exit with code 0.

### 01_variables.js (exit 0)

```text
level=info msg="attempts is 2"
level=info msg="string number boolean null undefined"
level=info msg="loose ==  : true"
level=info msg="strict ===: false"
level=info msg="converted : true"
level=info msg="const cannot be re-assigned: TypeError"
level=info msg="http://localhost:3333 small 1000"
    iterations...........: 1   3243.888514/s
```

### 02_functions.js (exit 0)

```text
level=info msg="200 in 1.2 ms"
level=info msg="veggie {\"maxCaloriesPerSlice\":1000,\"mustBeVegetarian\":true}"
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    http_req_failed................: 0.00% 0 out of 1
    http_reqs......................: 1     290.487071/s
    iterations.....................: 1     290.487071/s
```

### 03_objects.js (exit 0)

```text
level=info msg="10s application/json"
level=info msg="Content-Type, Authorization, X-Test-Run"
level=info msg="defaults untouched: true"
level=info msg="200 40.9 ms The Pink Quattro Stagioni Stuffed 6 375"
level=info msg="duration         40.87 ms"
level=info msg="blocked          0.44 ms"
level=info msg="looking_up       0.00 ms"
level=info msg="connecting       0.08 ms"
level=info msg="tls_handshaking  0.00 ms"
level=info msg="sending          0.06 ms"
level=info msg="waiting          40.75 ms"
level=info msg="receiving        0.06 ms"
    http_req_failed................: 0.00% 0 out of 1
    http_reqs......................: 1     23.841453/s
    iterations.....................: 1     23.841453/s
```

### 04_arrays.js (exit 0)

```text
level=info msg="true 3 doughs"
level=info msg="Thin | Thick | Stuffed"
level=info msg="light: Thin"
level=info msg="Thin has id 1 | undefined"
level=info msg="average calories: 200.0"
level=info msg="any over 250? true"
level=info msg="all have a name? true"
level=info msg="random: Stuffed | fixed for this VU: Thin | iter 0"
level=info msg="heaviest: Stuffed | first in original: Thin"
    http_req_failed................: 0.00% 0 out of 1
    http_reqs......................: 1     316.846741/s
    iterations.....................: 1     316.846741/s
```

### 05_strings_json.js (exit 0)

```text
level=info msg="http://localhost:3333/api/ingredients/olive%20oil"
level=info msg="object -> string {\"maxCaloriesPerSlice\":900,\"mustBeVegetarian\":false,\"excludedTools\":[\"Knife\"]}"
level=info msg="raw starts with: {\"pizza\":{\"id\":7771,\"name\":\"The Bold Cap"
level=info msg="true Stuffed"
level=info msg="not JSON (text/html; charset=utf-8): SyntaxError"
level=info msg="{\n  \"id\": 7771,\n  \"name\": \"The Bold Capricciosa\"\n}"
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      19.612595/s
    iterations.....................: 1      9.806298/s
```

### 06_modules.js (exit 0)

```text
level=info msg="http://localhost:3333 200 The Loud Romana true"
    checks_succeeded...: 100.00% 1 out of 1
    checks_failed......: 0.00%   0 out of 1
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      13.680926/s
    iterations.....................: 1      6.840463/s
```

### 07_async_await.js (exit 0)

```text
level=info msg="plain: 200"
level=info msg="one at a time: [ 200, 200 ] 3 ms"
level=info msg="together     : [ 200, 200 ] 1 ms"
level=info msg="without await: undefined | it is a Promise"
level=info msg="with await   : 200"
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      852.039143/s
    iterations.....................: 1      142.006524/s
```

### 08_errors.js (exit 0)

```text
level=info msg="order without token: status 401 body {\"error\":\"authentication failed\"}\n"
level=info msg="no pizza, skipping the rest of this iteration"
level=info msg="caught GoError: this body is HTML, not JSON"
level=info msg="finally always runs"
level=info msg="order without token: status 401 body {\"error\":\"authentication failed\"}\n"
level=error msg="TypeError: Cannot read property 'name' of undefined\n\tat default (file:///home/ubuntu/k6c/a10/s26/final/03_js_for_k6/08_errors.js:59:35(98))\n" executor=shared-iterations hint="script exception" scenario=default source=sta
    checks_succeeded...: 0.00%   0 out of 1
    checks_failed......: 100.00% 1 out of 1
    http_req_failed................: 50.00% 2 out of 4
    http_reqs......................: 4      373.385284/s
    iterations.....................: 3      280.038963/s
```

### 09_closures_init_vs_vu.js (exit 0)

```text
level=info msg="init code ran (VU 0)"
level=info msg="building the user list (once)"
level=info msg="init code ran (VU 1)"
level=info msg="init code ran (VU 2)"
level=info msg="init code ran (VU 3)"
level=info msg="vu3-order #1 user=cy this VU has made 1 request(s)"
level=info msg="vu2-order #1 user=bo this VU has made 1 request(s)"
level=info msg="vu1-order #1 user=ann this VU has made 1 request(s)"
level=info msg="vu3-order #2 user=cy this VU has made 2 request(s)"
level=info msg="vu1-order #2 user=ann this VU has made 2 request(s)"
level=info msg="vu2-order #2 user=bo this VU has made 2 request(s)"
level=info msg="init code ran (VU 0)"
level=info msg="teardown sees requestsSeenByThisVu = 0"
level=info msg="init code ran (VU 0)"
    all_requests...................: 6      673.297903/s
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      673.297903/s
    iterations.....................: 6      673.297903/s
```

### 10_optional_chaining.js (exit 0)

```text
level=info msg="status 401 body {\"error\":\"authentication failed\"}"
level=info msg="name: undefined | first ingredient: undefined"
level=info msg="?? keeps zero: 0 | || loses it: 3"
level=info msg="think time: 1 | label: (no pizza)"
level=info msg="with token: A Tame Napoletana"
    checks_succeeded...: 0.00%   0 out of 1
    checks_failed......: 100.00% 1 out of 1
    http_req_failed................: 50.00% 1 out of 2
    http_reqs......................: 2      30.853981/s
    iterations.....................: 1      15.426991/s
```

### 11_classes.js (exit 0)

```text
level=info msg="VU 2: A Lucky Prosciutto -> rating status 201"
level=info msg="VU 1: A Warm Quattro Formaggi -> rating status 201"
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      63.059574/s
    iterations.....................: 2      21.019858/s
```

### 12_random_dates.js (exit 0)

```text
level=info msg="VU 2 paused 0.36 s, dice roll 1"
level=info msg="small 3 ltxzxr c9ced71a-3647-4ea5-bf57-bf942890c86c"
level=info msg=user_1795028458585_1
level=info msg="2026-11-18T19:00:58.585Z -> 2026-11-19"
level=info msg="action: browse"
level=info msg="VU 1 paused 0.46 s, dice roll 1"
level=info msg="medium 4 wrpndr 4d03f1ab-5620-4a57-8253-16c2b1f12c22"
level=info msg=user_1795028458686_0
level=info msg="2026-11-18T19:00:58.686Z -> 2026-11-19"
level=info msg="action: browse"
level=info msg="VU 2 paused 0.47 s, dice roll 6"
level=info msg="medium 3 oerimi 87280ab4-42c7-4672-8279-b69ac3ffa1f9"
level=info msg=user_1795028459053_2
level=info msg="2026-11-18T19:00:59.053Z -> 2026-11-19"
level=info msg="action: browse"
level=info msg="VU 1 paused 0.43 s, dice roll 4"
level=info msg="medium 1 qtttro 9d62522a-d08d-4b08-8566-fa8beadd2911"
level=info msg=user_1795028459115_3
level=info msg="2026-11-18T19:00:59.115Z -> 2026-11-19"
level=info msg="action: search"
    iterations...........: 4   4.489017/s
```

Notes:
- `08_errors.js`: the `level=error ... hint="script exception"` line is intended; exit code is still 0.
- `10_optional_chaining.js`: `checks_failed 1 out of 1` is intended (request without a token).
- `07_async_await.js`: sequential and parallel both take 1-2 ms on localhost; the lesson says so.

## 26.4 `k6 run --no-color -q 04_jmeter_equivalent.js` in `final/` (exit 0)

```text

  █ THRESHOLDS 

    checks
    ✓ 'rate>0.99' rate=100.00%

    http_req_duration{name:pizza}
    ✓ 'p(95)<500' p(95)=104.9ms

    http_req_failed
    ✓ 'rate<0.01' rate=0.00%

  █ TOTAL RESULTS 

    checks_total.......: 895     33.715252/s
    checks_succeeded...: 100.00% 895 out of 895
    checks_failed......: 0.00%   0 out of 895

    ✓ login 200
    ✓ token present
    ✓ quotes 200
    ✓ pizza 200
    ✓ pizza has a name

    HTTP
    http_req_duration..............: avg=40.41ms min=243.84µs med=55.75ms max=111.79ms p(90)=82.71ms  p(95)=98.87ms
      { expected_response:true }...: avg=40.41ms min=243.84µs med=55.75ms max=111.79ms p(90)=82.71ms  p(95)=98.87ms
      { name:pizza }...............: avg=63.12ms min=10.63ms  med=62.75ms max=111.79ms p(90)=102.91ms p(95)=104.9ms
    http_req_failed................: 0.00%  0 out of 547
    http_reqs......................: 547    20.605858/s

    EXECUTION
    iteration_duration.............: avg=1.12s   min=1.06s    med=1.12s   max=1.17s    p(90)=1.16s    p(95)=1.16s  
    iterations.....................: 179    6.74305/s
    vus............................: 6      min=0        max=10
    vus_max........................: 10     min=10       max=10

    NETWORK
    data_received..................: 282 kB 11 kB/s
    data_sent......................: 91 kB  3.4 kB/s

```

`04_sample_plan.jmx`: parsed with Python `xml.dom.minidom` (valid XML). NOT run in JMeter (not installed on the box).

`jmeter-to-k6` status check (from the Mac, 2026-11-18):

```text
$ curl -sL https://api.github.com/repos/grafana/jmeter-to-k6
{'full_name': 'grafana-cold-storage/jmeter-to-k6', 'archived': True, 'pushed_at': '2022-02-07T12:39:26Z',
 'description': 'Converts JMeter .jmx files to k6 JS code'}
$ curl -s https://registry.npmjs.org/jmeter-to-k6   ->  dist-tags latest 1.0.0, published 2020-05-22
```

CSV module check: `k6 x docs javascript-api k6-experimental csv` -> "Caution: This is an experimental module."
(so the mapping table names papaparse + SharedArray as the stable path).

## Assignment solution: `k6 run --no-color -q translate_fragment.js` in `assignments/solution/` (exit 0)

```text

    http_req_duration{name:doughs}
    ✓ 'p(95)<300' p(95)=1.57ms

    http_req_failed
    ✓ 'rate<0.01' rate=0.00%

  █ TOTAL RESULTS 

    checks_total.......: 40      4.774096/s
    checks_succeeded...: 100.00% 40 out of 40
    checks_failed......: 0.00%   0 out of 40

    ✓ code 200
    ✓ dough name extracted

    HTTP
    http_req_duration..............: avg=956.61µs min=480.03µs med=955.95µs max=1.71ms p(90)=1.2ms p(95)=1.57ms
      { expected_response:true }...: avg=956.61µs min=480.03µs med=955.95µs max=1.71ms p(90)=1.2ms p(95)=1.57ms
      { name:doughs }..............: avg=956.61µs min=480.03µs med=955.95µs max=1.71ms p(90)=1.2ms p(95)=1.57ms
    http_req_failed................: 0.00%  0 out of 20
    http_reqs......................: 20     2.387048/s

    EXECUTION
    iteration_duration.............: avg=1.49s    min=524.52ms med=1.16s    max=4.83s  p(90)=3.46s p(95)=3.68s 
    iterations.....................: 20     2.387048/s
    vus............................: 1      min=1       max=5
    vus_max........................: 5      min=5       max=5

    NETWORK
    data_received..................: 5.6 kB 664 B/s
    data_sent......................: 2.4 kB 284 B/s

```

The self-check question (`-e TOKEN=`):

```text
$ k6 run -q -e TOKEN= translate_fragment.js            -> exit 0 (|| falls back to the default token)
$ (same script with ?? instead of ||) -e TOKEN=        -> exit 99
    ✗ 'rate==1' rate=0.00%
    ✗ 'rate<0.01' rate=100.00%
    ✗ code 200            ↳  0% — ✓ 0 / ✗ 20
level=error msg="thresholds on metrics 'checks, http_req_failed' have been crossed"
```

## Things the runs taught us

- QuickPizza's `POST /api/users/token/login` returns 200 and a token for user `default` with a WRONG password
  (`curl ... -d '{"username":"default","password":"wrong"}'` -> `{"token":"abcdef0123456789"} 200`).
  So a "failed login" cannot be demonstrated on QuickPizza; `08_errors.js` uses a pizza order without a token (401) instead.
- `res.json()` on an HTML body throws an error whose `name` is `GoError`, while `JSON.parse` throws `SyntaxError`.
- Init code ran for "VU 0" three times in `09_closures_init_vs_vu.js` (options read, setup/teardown runtimes) besides once per VU.

## Lane 3 additions (2026-11-19, lane 3 box `i-0xxxxxxxxxxxxxxxx`)

Changes by lane 3: lesson numbers removed from header lines; section numbers in `02_resume_lines.md` and
`04_jmeter_to_k6.md` replaced by section names; new `03_quick_reference.md` (the renamed lesson "Quick reference: the k6
APIs and JavaScript you used"); the `.jmx` header now says it was run in JMeter.

### JMeter 5.6.3 installed on the lane 3 box (Apache archive, checksum verified)

```
cd ~ && mkdir -p tools && cd tools
curl -sSfLO https://archive.apache.org/dist/jmeter/binaries/apache-jmeter-5.6.3.tgz
curl -sSfLO https://archive.apache.org/dist/jmeter/binaries/apache-jmeter-5.6.3.tgz.sha512
sha512sum -c apache-jmeter-5.6.3.tgz.sha512        # apache-jmeter-5.6.3.tgz: OK
tar xzf apache-jmeter-5.6.3.tgz
sudo ln -sf ~/tools/apache-jmeter-5.6.3/bin/jmeter /usr/local/bin/jmeter   # Java 21 is already on the box
```

### the sample plan, run in JMeter (after the k6 script registered the CSV users)

```
$ jmeter -n -t 04_sample_plan.jmx -l results.jtl
summary +     29 in 00:00:08 =    3.6/s Avg:    45 Min:     1 Max:   107 Err:     0 (0.00%) Active: 9 Started: 9 Finished: 0
summary +    164 in 00:00:17 =    9.7/s Avg:    41 Min:     1 Max:   105 Err:     0 (0.00%) Active: 0 Started: 10 Finished: 10
summary =    193 in 00:00:25 =    7.7/s Avg:    41 Min:     1 Max:   107 Err:     0 (0.00%)
samples by label: POST login 68 (200), GET quotes 64 (200), POST pizza 61 (200)
```
Run before the users existed: every login 401 (`Err: 130 (66.67%)`), so the lesson registers them first.

### the k6 translation, same box, same minute

```
$ k6 run -q 04_jmeter_equivalent.js
    ✓ 'rate>0.99' rate=100.00%
    ✓ 'p(95)<500' p(95)=103.51ms
    ✓ 'rate<0.01' rate=0.00%
    ✓ login 200 / token present / quotes 200 / pizza 200 / pizza has a name
    http_reqs......................: 553    20.766161/s
    iterations.....................: 181    6.796881/s
```
Same 10 users, about 2.7 times the request rate: the JMeter Constant Timer (thread-group scope) pauses before each of
the three samplers, k6's `sleep(1)` once per iteration. The lesson's point: compare rates and percentiles, not threads.

### k6 x docs (v2.4.0, docs extension v0.0.12 from the box's cache)

```
$ k6 x docs            -> "# k6 v2.4.x" and the topic list (cloud-rest-api ... grafana-cloud-k6)
$ k6 x docs http get   -> "# get( url, [params] )", parameter table, Returns: Response, example (25 lines)
$ k6 x docs search abortOnFail -> examples/..., k6-metrics/rate/..., testing-guides/... , using-k6/thresholds
```
