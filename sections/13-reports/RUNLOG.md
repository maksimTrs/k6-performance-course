# Section 13 run log

Build box: Ubuntu 24.04, 16 vCPU, k6 v2.4.0 (commit dd9395906d, go1.26.11), Python 3.12 with pandas 3.1.1 and
matplotlib 3.11.2 (venv `~/k6c/a6/venv`), Google Chrome 157 (PDF printing). Date: 18 Nov 2026 (UTC).
Target: the shared QuickPizza on `localhost:3333`. All runs from `~/k6c/a6/s13/final`.
Output is the real tail of each run; blank lines and the `data_*` / `vus*` lines are cut.
The box is shared by ten agents: QuickPizza was under other agents' load during some runs, which is visible
below and is used on purpose in lesson 13.8.

## Scripted pass

### 13.1 Reading results (planted 503s)

```
$ k6 run -q -e ERROR_EVERY=20 01_reading_results.js
    checks
    ✗ 'rate>0.99' rate=97.99%
    http_req_duration
    ✓ 'p(95)<400' p(95)=104.74ms
      {name:checkout}
      ✓ 'p(95)<250' p(95)=102.23ms
      {name:pizza}
      ✓ 'p(95)<300' p(95)=114.61ms
      {name:quotes}
      ✓ 'p(95)<100' p(95)=2.41ms
    http_req_failed
    ✗ 'rate<0.01' rate=2.65%
  █ TOTAL RESULTS 
    checks_total.......: 498    19.693325/s
    checks_succeeded...: 97.99% 488 out of 498
    checks_failed......: 2.00%  10 out of 498
    ✓ quotes: status 200
    ✓ pizza: status 200
    ✓ pizza: has a name
    ✗ checkout: status 200
      ↳  92% — ✓ 122 / ✗ 10
    HTTP
    http_req_duration..............: count=376 avg=57.28ms  med=74.43ms  p(90)=101.55ms p(95)=104.74ms p(99)=117.7ms  max=141.58ms
      { expected_response:true }...: count=366 avg=58.84ms  med=77.43ms  p(90)=101.56ms p(95)=105.12ms p(99)=117.74ms max=141.58ms
      { name:checkout }............: count=132 avg=93.55ms  med=100.9ms  p(90)=101.61ms p(95)=102.23ms p(99)=104.51ms max=105.31ms
      { name:pizza }...............: count=122 avg=74.11ms  med=77.43ms  p(90)=108.33ms p(95)=114.61ms p(99)=124.7ms  max=141.58ms
      { name:quotes }..............: count=122 avg=1.22ms   med=759.8µs  p(90)=1.53ms   p(95)=2.41ms   p(99)=10.44ms  max=13.46ms 
    http_req_failed................: 2.65%  10 out of 376
    http_reqs......................: 376    14.868856/s
    EXECUTION
    iteration_duration.............: count=122 avg=942.01ms med=949.72ms p(90)=1.14s    p(95)=1.17s    p(99)=1.2s     max=1.2s    
    iterations.....................: 122    4.824469/s
    NETWORK
time="2026-11-18T19:31:22Z" level=error msg="thresholds on metrics 'checks, http_req_failed' have been crossed"
exit code: 99
```

### 13.2 Web dashboard + HTML export

```
$ bash 02_web_dashboard.sh | grep -E 'dashboard answered|exit code|web-dashboard-report'
time="2026-11-18T19:32:03Z" level=error msg="thresholds on metrics 'checks, http_req_failed' have been crossed"
dashboard answered with HTTP 200 at http://localhost:5665/ui/?endpoint=/
k6 exit code: 99 (99 = a threshold failed, as planned)
-rw-rw-r-- 1 ubuntu ubuntu 171840 Nov 18 19:32 ../samples/web-dashboard-report-flag.html
-rw-rw-r-- 1 ubuntu ubuntu 175724 Nov 18 19:32 ../samples/web-dashboard-report.html
exit code: 0
```

### 13.3 Summary modes and JSON summary

```
$ bash 03_summary_modes.sh | grep -v -E '^\s+(✓|✗)' | grep -v 'level=info'
===== --summary-mode=compact (default) =====
  █ THRESHOLDS 
    checks
    http_req_duration
      {name:checkout}
      {name:pizza}
      {name:quotes}
    http_req_failed
  █ TOTAL RESULTS 
    checks_total.......: 236     17.358635/s
    checks_succeeded...: 100.00% 236 out of 236
    checks_failed......: 0.00%   0 out of 236
    HTTP
    http_req_duration..............: count=177 avg=56.46ms  med=69.33ms  p(90)=101.19ms p(95)=101.84ms p(99)=111.54ms max=113.54ms
      { expected_response:true }...: count=177 avg=56.46ms  med=69.33ms  p(90)=101.19ms p(95)=101.84ms p(99)=111.54ms max=113.54ms
      { name:checkout }............: count=59  avg=100.8ms  med=100.72ms p(90)=101.27ms p(95)=101.31ms p(99)=101.38ms max=101.39ms
      { name:pizza }...............: count=59  avg=67.95ms  med=69.33ms  p(90)=105.1ms  p(95)=109.66ms p(99)=112.78ms max=113.54ms
      { name:quotes }..............: count=59  avg=635.97µs med=562.75µs p(90)=856.92µs p(95)=971.79µs p(99)=2.58ms   max=3.61ms  
===== --summary-mode=full =====
3:  █ THRESHOLDS 
24:  █ TOTAL RESULTS 
61:  █ SCENARIO: shoppers 
===== --summary-mode=disabled =====
exit code: 0
===== --summary-trend-stats / --summary-time-unit =====
    http_req_duration
--
    http_req_duration..............: count=189 med=57.77ms  p(95)=101.28ms  p(99)=110.03ms  p(99.9)=117.78ms  max=118.75ms 
      { expected_response:true }...: count=189 med=57.77ms  p(95)=101.28ms  p(99)=110.03ms  p(99.9)=117.78ms  max=118.75ms 
      { name:checkout }............: count=63  med=100.62ms p(95)=101.33ms  p(99)=104.91ms  p(99.9)=109.09ms  max=109.55ms 
===== --summary-export (classic format) =====
['root_group', 'metrics']
{'p(95)': 101.2167948, 'p(99)': 106.71682908000005, 'max': 110.650643, 'count': 177, 'avg': 55.45118542937853, 'med': 71.182768, 'p(90)': 100.85388520000001, 'thresholds': {'p(95)<400': False}}
===== --summary-export + --new-machine-readable-summary =====
['config', 'metadata', 'results', 'version'] {'generated_at': '2026-11-18T19:33:41.160916926Z', 'k6_version': '2.4.0'}
{'contains': 'time', 'name': 'http_req_duration', 'type': 'trend', 'values': {'avg': 56.27301792896177, 'max': 111.725929, 'med': 70.231375, 'min': None, 'p90': 101.09510660000001, 'p95': 101.36117490
exit code: 0
```

### 13.4 handleSummary: text + JSON + JUnit

```
$ k6 run -q -e ERROR_EVERY=20 04_handle_summary.js | tail -4; cat ../samples/junit.xml; head -1 ../samples/summary.txt
time="2026-11-18T19:34:06Z" level=error msg="thresholds on metrics 'checks, http_req_failed' have been crossed"
SUMMARY requests=394 (15.4/s) p95=103ms max=115ms errors=2.54%
<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="k6 thresholds" tests="6" failures="2">
    <testcase classname="k6.thresholds" name="http_req_duration: p(95)&lt;400"/>
    <testcase classname="k6.thresholds" name="http_req_failed: rate&lt;0.01">
      <failure message="threshold crossed">{&quot;rate&quot;:0.025380710659898477,&quot;passes&quot;:10,&quot;fails&quot;:384}</failure>
    </testcase>
    <testcase classname="k6.thresholds" name="http_req_duration{name:pizza}: p(95)&lt;300"/>
    <testcase classname="k6.thresholds" name="http_req_duration{name:checkout}: p(95)&lt;250"/>
    <testcase classname="k6.thresholds" name="checks: rate>0.99">
      <failure message="threshold crossed">{&quot;passes&quot;:512,&quot;fails&quot;:10,&quot;rate&quot;:0.9808429118773946}</failure>
    </testcase>
    <testcase classname="k6.thresholds" name="http_req_duration{name:quotes}: p(95)&lt;100"/>
  </testsuite>
</testsuites>
requests=394 (15.4/s) p95=103ms max=115ms errors=2.54%
exit code: 0
```

### 13.5 k6-reporter HTML

```
$ k6 run -q -e ERROR_EVERY=20 05_k6_reporter.js 2>&1 | grep -E 'k6-reporter|crossed'; ls -la ../samples/k6-reporter.html; grep -o '<title>[^<]*' ../samples/k6-reporter.html
time="2026-11-18T19:34:32Z" level=info msg="[k6-reporter v3.0.4] Generating HTML summary report, with theme: default" source=console
-rw-rw-r-- 1 ubuntu ubuntu 28846 Nov 18 19:34 ../samples/k6-reporter.html
<title>QuickPizza shopper journey
exit code: 0
```

### 13.5 k6-reporter with --new-machine-readable-summary (breaks, as the lesson says)

```
$ k6 run -q -e DURATION=5s -e OUT_DIR=/tmp --new-machine-readable-summary 05_k6_reporter.js 2>&1 | grep -E 'TypeError' | cut -c1-160
time="2026-11-18T19:34:43Z" level=error msg="TypeError: Cannot read property 'checks' of undefined\n\tat e (https://raw.githubusercontent.com/benc-uk/k6-reporte
exit code: 0
```

### 13.6 Raw outputs

```
$ k6 run -q --out json=../samples/raw.json.gz --out csv=../samples/raw.csv.gz -e ERROR_EVERY=20 01_reading_results.js >/dev/null 2>&1; ls -la ../samples/raw.*; zcat ../samples/raw.csv.gz | head -2 | cut -c1-200
-rw-rw-r-- 1 ubuntu ubuntu 23543 Nov 18 19:35 ../samples/raw.csv.gz
-rw-rw-r-- 1 ubuntu ubuntu 58565 Nov 18 19:35 ../samples/raw.json.gz
metric_name,timestamp,metric_value,check,error,error_code,expected_response,group,method,name,proto,scenario,service,status,subproto,tls_version,url,extra_tags,metadata
http_reqs,1795030483,1.000000,,,,true,::browse,GET,quotes,HTTP/1.1,shoppers,,200,,,quotes,,
exit code: 0
```

### 13.6 Python analysis (CSV)

```
$ python3 06_analyze_raw.py ../samples/raw.csv.gz --png ../samples/timeline.png | tee ../samples/analysis.txt
394 request samples from 2026-11-18 19:34:43 to 2026-11-18 19:35:08
Percentiles per endpoint (ms):
          count    p50    p90    p95    p99    max
name                                              
checkout    138  101.2  102.2  104.0  117.8  119.8
pizza       128   76.1  116.1  121.2  127.9  200.6
quotes      128    0.8    2.3    4.9   15.4   20.1 
Timeline, 2 s buckets:
                      rps  p95_ms  error_pct
time                                        
2026-11-18 19:34:42   2.0    95.3       25.0
2026-11-18 19:34:44   8.5   138.0       11.8
2026-11-18 19:34:46  17.5   107.3        5.7
2026-11-18 19:34:48  14.5   120.0        0.0
2026-11-18 19:34:50  16.5   119.4        0.0
2026-11-18 19:34:52  18.0   116.3        0.0
2026-11-18 19:34:54  17.0   110.4        0.0
2026-11-18 19:34:56  18.0   101.3        0.0
2026-11-18 19:34:58  17.0   110.9        0.0
2026-11-18 19:35:00  16.5   102.4        0.0
2026-11-18 19:35:02  16.5   103.4        9.1
2026-11-18 19:35:04  17.5   106.0        5.7
2026-11-18 19:35:06  13.5   104.9        0.0
2026-11-18 19:35:08   4.0   102.5        0.0
chart written to ../samples/timeline.png
exit code: 0
```

### 13.6 Python analysis (JSON, same numbers)

```
$ python3 06_analyze_raw.py ../samples/raw.json.gz | head -9
394 request samples from 2026-11-18 19:34:43.728351178 to 2026-11-18 19:35:08.889700290
Percentiles per endpoint (ms):
          count    p50    p90    p95    p99    max
name                                              
checkout    138  101.2  102.2  104.0  117.8  119.8
pizza       128   76.1  116.1  121.2  127.9  200.6
quotes      128    0.8    2.3    4.9   15.4   20.1 
exit code: 0
```

### 13.7 Two runs

```
$ k6 run --quiet --summary-export=../samples/baseline.json 01_reading_results.js >/dev/null 2>&1; echo baseline exit $?; k6 run --quiet --summary-export=../samples/candidate.json -e CHECKOUT_DELAY=0.13 01_reading_results.js >/dev/null 2>&1; echo candidate exit $?
baseline exit 99
candidate exit 99
exit code: 0
```

### 13.7 Compare baseline vs candidate

```
$ python3 07_compare_runs.py ../samples/baseline.json ../samples/candidate.json --md ../samples/compare.md
metric                 baseline  candidate  change  verdict
---------------------  --------  ---------  ------  -------
all requests p95 (ms)    106.88     131.39  +22.9%    WORSE
quotes p95 (ms)            6.26       4.12  -34.1%     same
pizza p95 (ms)           120.98     112.37   -7.1%     same
checkout p95 (ms)        102.25     131.67  +28.8%    WORSE
error rate (%)             0.00       0.00   +0.0%     same
throughput (req/s)        14.74      13.94   -5.4%     same

VERDICT: REGRESSION in 2 metric(s): all requests p95 (ms), checkout p95 (ms)

exit code: 1
```

### 13.7 Compare a run with itself

```
$ python3 07_compare_runs.py ../samples/baseline.json ../samples/baseline.json | tail -2
VERDICT: no regression (tolerance 10 %)
exit code: 0
```

### 13.8 Noise: same build twice (baseline vs rerun)

```
$ python3 08_noise_study.py compare baseline rerun --metric 'http_req_duration{name:checkout}' --stat 'p(95)'
metric: http_req_duration{name:checkout}  statistic: p(95)
baseline   runs=5  values=[102.1, 101.3, 101.3, 101.3, 101.2]
           mean=101.46  min=101.19  max=102.13  sd=0.38  CV=0.4%
rerun      runs=5  values=[101.4, 101.4, 105.1, 110.8, 102.2]
           mean=104.18  min=101.38  max=110.77  sd=3.99  CV=3.8%
change of the mean: +2.7%   noise level (largest CV): 3.8%   p-value: 0.056
VERDICT: NOT PROVEN. The gap is within what the same build does on its own. Run more, or accept it.
exit code: 0
```

### 13.8 Noise: 5 % slower checkout (baseline vs candidate)

```
$ python3 08_noise_study.py compare baseline candidate --metric "http_req_duration{name:checkout}" --stat "p(95)"
metric: http_req_duration{name:checkout}  statistic: p(95)

baseline   runs=5  values=[102.1, 101.3, 101.3, 101.3, 101.2]
           mean=101.46  min=101.19  max=102.13  sd=0.38  CV=0.4%
candidate  runs=5  values=[106.3, 106.3, 106.8, 108.4, 106.9]
           mean=106.94  min=106.32  max=108.43  sd=0.87  CV=0.8%

change of the mean: +5.4%   noise level (largest CV): 0.8%   p-value: 0.008
VERDICT: the difference is REAL (slower by 5.4%).
exit code: 1
```

### 13.8 Noise on a noisier metric (pizza p95, same comparison)

```
$ python3 08_noise_study.py compare baseline candidate --metric 'http_req_duration{name:pizza}' --stat 'p(95)'
metric: http_req_duration{name:pizza}  statistic: p(95)
baseline   runs=5  values=[115.4, 114.1, 111.7, 110.6, 110.6]
           mean=112.49  min=110.57  max=115.44  sd=2.20  CV=2.0%
candidate  runs=5  values=[109.4, 108.7, 113.0, 116.9, 110.4]
           mean=111.69  min=108.67  max=116.91  sd=3.35  CV=3.0%
change of the mean: -0.7%   noise level (largest CV): 3.0%   p-value: 0.667
VERDICT: NOT PROVEN. The gap is within what the same build does on its own. Run more, or accept it.
exit code: 0
```

### 13.8 Noise: all requests p95

```
$ python3 08_noise_study.py compare baseline rerun
metric: http_req_duration  statistic: p(95)
baseline   runs=5  values=[106.6, 102.6, 101.5, 101.4, 101.6]
           mean=102.75  min=101.44  max=106.65  sd=2.23  CV=2.2%
rerun      runs=5  values=[104.3, 103.0, 117.3, 118.6, 105.4]
           mean=109.71  min=102.98  max=118.58  sd=7.58  CV=6.9%
change of the mean: +6.8%   noise level (largest CV): 6.9%   p-value: 0.071
VERDICT: NOT PROVEN. The gap is within what the same build does on its own. Run more, or accept it.
exit code: 0
```

### 13.9 Manager report HTML + PDF

```
$ python3 09_manager_report.py ../samples/summary.json --title 'QuickPizza checkout' --chart ../samples/timeline.png --out ../samples/manager-report.html --pdf; python3 -c "from pypdf import PdfReader; print('pdf pages:', len(PdfReader('../samples/manager-report.pdf').pages))"; ls -la ../samples/manager-report.*
wrote ../samples/manager-report.html
wrote ../samples/manager-report.pdf
pdf pages: 1
-rw-rw-r-- 1 ubuntu ubuntu 134446 Nov 18 19:36 ../samples/manager-report.html
-rw-rw-r-- 1 ubuntu ubuntu 144314 Nov 18 19:36 ../samples/manager-report.pdf
exit code: 0
```


## The practice task (`assignments/solution.sh`), full run

```
$ PYTHON=~/k6c/a6/venv/bin/python bash solution.sh
baseline: requests=378 (14.9/s) p95=101ms max=114ms errors=0.00%
metric                    baseline  candidate   change  verdict
------------------------  --------  ---------  -------  -------
all requests p95 (ms)       101.25     106.80    +5.5%     same
all requests median (ms)     63.09      71.77   +13.8%    WORSE
quotes p95 (ms)               0.93       2.27  +145.9%     same
pizza p95 (ms)              108.42     113.53    +4.7%     same
checkout p95 (ms)           101.22     106.85    +5.6%     same
error rate (%)                0.00       0.00    +0.0%     same
throughput (req/s)           14.93      14.75    -1.2%     same

VERDICT: REGRESSION in 1 metric(s): all requests median (ms)

single-run compare exit code: 1
run 1/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-base-1.json 01_reading_results.js
run 2/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-base-2.json 01_reading_results.js
run 3/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-base-3.json 01_reading_results.js
run 4/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-base-4.json 01_reading_results.js
run 5/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-base-5.json 01_reading_results.js
run 1/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-cand-1.json -e CHECKOUT_DELAY=0.105 01_reading_results.js
run 2/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-cand-2.json -e CHECKOUT_DELAY=0.105 01_reading_results.js
run 3/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-cand-3.json -e CHECKOUT_DELAY=0.105 01_reading_results.js
run 4/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-cand-4.json -e CHECKOUT_DELAY=0.105 01_reading_results.js
run 5/5: run --quiet --summary-export=/home/ubuntu/k6c/a6/s13/samples/noise/practice-cand-5.json -e CHECKOUT_DELAY=0.105 01_reading_results.js
metric: http_req_duration{name:checkout}  statistic: p(95)

practice-base runs=5  values=[101.4, 101.9, 101.7, 101.4, 101.4]
           mean=101.56  min=101.37  max=101.90  sd=0.24  CV=0.2%
practice-cand runs=5  values=[106.4, 106.5, 107.7, 106.3, 107.2]
           mean=106.81  min=106.28  max=107.72  sd=0.62  CV=0.6%

change of the mean: +5.2%   noise level (largest CV): 0.6%   p-value: 0.008
VERDICT: the difference is REAL (slower by 5.2%).
wrote /home/ubuntu/k6c/a6/s13/assignments/out/manager-report.html
wrote /home/ubuntu/k6c/a6/s13/assignments/out/manager-report.pdf
total 100
drwxrwxr-x 2 ubuntu ubuntu  4096 Nov 18 19:41 .
drwxr-xr-x 3 ubuntu ubuntu  4096 Nov 18 19:36 ..
-rw-rw-r-- 1 ubuntu ubuntu  7119 Nov 18 19:36 candidate.json
-rw-rw-r-- 1 ubuntu ubuntu   551 Nov 18 19:36 compare.md
-rw-rw-r-- 1 ubuntu ubuntu   649 Nov 18 19:36 junit.xml
-rw-rw-r-- 1 ubuntu ubuntu  4004 Nov 18 19:41 manager-report.html
-rw-rw-r-- 1 ubuntu ubuntu 53445 Nov 18 19:41 manager-report.pdf
-rw-rw-r-- 1 ubuntu ubuntu   447 Nov 18 19:41 noise.txt
-rw-rw-r-- 1 ubuntu ubuntu  7374 Nov 18 19:36 summary.json
-rw-rw-r-- 1 ubuntu ubuntu  2319 Nov 18 19:36 summary.txt
```
Note: this run used the first version of `07_compare_runs.py`, which still had an "all requests median" row; that
row is what triggered `REGRESSION in 1 metric(s)` above. The overall median of a three-endpoint mix jumps between
two endpoints from run to run, so the row was removed. The same two files with the final tool:
`VERDICT: no regression (tolerance 10 %)`, exit 0 (checkout p95 101.22 -> 106.85 ms, +5.6 %, "same").

## Notes on runs that went wrong (kept because they are the lesson)

1. **A dirty pair.** The first scripted run of lesson 13.7 happened while another agent was loading QuickPizza:
```
$ python3 07_compare_runs.py ../samples/baseline.json ../samples/candidate.json --md ../samples/compare.md
metric                    baseline  candidate   change  verdict
------------------------  --------  ---------  -------  -------
all requests p95 (ms)       553.20     281.82   -49.1%   better
all requests median (ms)    100.73     130.68   +29.7%    WORSE
quotes p95 (ms)              58.96      48.14   -18.3%   better
pizza p95 (ms)              758.89     544.70   -28.2%   better
checkout p95 (ms)           112.66     138.16   +22.6%    WORSE
error rate (%)                0.34       0.00  -100.0%   better
throughput (req/s)           11.77      12.12    +3.0%     same
VERDICT: REGRESSION in 2 metric(s): all requests median (ms), checkout p95 (ms)
exit code: 1
```
   The baseline had pizza p95 = 759 ms and 0.34 % errors, the candidate (the SLOWER build) looked 49 % "better".
   One run against one run on a shared system proves nothing. The pair was run again when the box was quieter;
   that clean pair is the one in the scripted pass above and in `samples/compare.md`.
2. **`--summary-mode=disabled` and `--summary-export` together write no file.** The first version of
   `08_noise_study.py` used both and produced five runs and zero files. Also confirmed: with `disabled`,
   `handleSummary` is not called (`04_handle_summary.js` wrote nothing).
3. **Same build, different numbers.** `baseline` vs `rerun` are ten runs of the identical test. The second five
   ran while other agents were busy: checkout p95 mean +2.7 % (p = 0.056), all-requests p95 +6.8 % (p = 0.071).
   Both correctly end as NOT PROVEN.
4. In the scripted pass the block "13.8 Noise: 5 % slower checkout" was first captured through `| tee`, which hid
   the tool's exit code. It was captured again without the pipe: exit code 1 (= a real slowdown).
5. New-format summary (`--new-machine-readable-summary`) with `summaryTrendStats: ['count','avg','med','p(90)',
   'p(95)','p(99)','max']`: the values were `avg, max, med, min: null, p90, p95`. `count` and `p(99)` were not
   exported and `min` (not requested) was null.
