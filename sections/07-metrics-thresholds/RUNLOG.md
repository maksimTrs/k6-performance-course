# RUNLOG: Section 7, metrics, thresholds, tags, groups

Every block below is a real command and its real output from the build box (k6 v2.4.0, linux/amd64, 16 vCPU),
recorded on 2026-11-18 by one script that ran all lessons in order. Output is filtered only to drop blank lines,
the banner, the data_sent / data_received lines and the `expected_response:true` sub-lines. Repeated `fail()` stack
traces are cut after the second one. Long lines are cut at 210 characters.

QuickPizza: the scripts default to the shared instance on 3333. It was under load from other course builds during
recording, so these runs used a second QuickPizza container of the same image on port 18033
(`-e BASE_URL=http://localhost:18033`, not shown in the commands). The last block is lesson 7.3 against the shared
instance on 3333 with no override.

## 7.1 Built-in HTTP metrics and the request timeline

```text
$ k6 run 01_builtin_http_metrics.js
time="2026-11-18T19:21:27Z" level=info msg="1 first request        blocked=    0.25 connecting=    0.09 tls=    0.00 sending=    0.04 waiting=    0.49 receiving=    0.08 | duration=    0.61" source=console
time="2026-11-18T19:21:27Z" level=info msg="2 reused connection    blocked=    0.00 connecting=    0.00 tls=    0.00 sending=    0.01 waiting=    0.40 receiving=    0.06 | duration=    0.47" source=console
time="2026-11-18T19:21:27Z" level=info msg="3 slow server          blocked=    0.00 connecting=    0.00 tls=    0.00 sending=    0.01 waiting=  301.04 receiving=    0.07 | duration=  301.12" source=console
time="2026-11-18T19:21:27Z" level=info msg="4 large response       blocked=    0.00 connecting=    0.00 tls=    0.00 sending=    0.01 waiting=    5.05 receiving=    5.36 | duration=   10.43" source=console
time="2026-11-18T19:21:27Z" level=info msg="sending + waiting + receiving = 10.43 ms, duration = 10.43 ms" source=console
    http_req_duration..............: min=470.5µs  avg=78.15ms  max=301.12ms
    http_req_failed................: 0.00%  0 out of 4
    http_reqs......................: 4      12.730894/s
    iteration_duration.............: min=313.92ms avg=313.92ms max=313.92ms
    iterations.....................: 1      3.182723/s
exit code: 0
```

## 7.2 Counter, gauge, rate, trend

```text
$ k6 run 02_metric_types.js
    last_pizza_toppings
    ✓ 'value>0' value=7
    pizza_calories_per_slice
    ✓ 'avg<1200' avg=554.72973
    ✓ 'max<3000' max=925
    pizza_wait_time
    ✓ 'p(95)<500' p(95)=105.85ms
    pizzas_recommended
    ✓ 'count>10' count=37
    vegetarian_pizzas
    ✓ 'rate<0.9' rate=29.72%
    last_pizza_toppings............: 7      min=5        max=8
    pizza_calories_per_slice.......: avg=554.72973 min=350      med=575      max=925      p(90)=700      p(95)=725     
    pizza_wait_time................: avg=62.1ms    min=14.21ms  med=62.13ms  max=110.42ms p(90)=103.88ms p(95)=105.85ms
    pizzas_recommended.............: 37     3.505361/s
    vegetarian_pizzas..............: 29.72% 11 out of 37
    http_req_duration..............: avg=62.19ms   min=14.3ms   med=62.28ms  max=110.49ms p(90)=103.96ms p(95)=105.93ms
    http_req_failed................: 0.00%  0 out of 37
    http_reqs......................: 37     3.505361/s
    iteration_duration.............: avg=562.89ms  min=514.88ms med=563.29ms max=611.36ms p(90)=604.41ms p(95)=606.63ms
    iterations.....................: 37     3.505361/s
    vus............................: 2      min=2        max=2
    vus_max........................: 2      min=2        max=2
exit code: 0
```

## 7.3 Thresholds: pass or fail

```text
$ k6 run 03_thresholds_pass_fail.js
time="2026-11-18T19:21:48Z" level=info msg="rule under test: p(95) < 500 ms. Now check the exit code with: echo $?" source=console
    http_req_duration
    ✓ 'p(95)<500' p(95)=104.18ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    http_reqs
    ✓ 'count>100' count=380
    http_req_duration..............: avg=32.94ms  med=13.89ms  p(95)=104.18ms max=119.91ms
    http_req_failed................: 0.00%  0 out of 380
    http_reqs......................: 380    37.050048/s
    iteration_duration.............: avg=266.65ms med=263.76ms p(95)=314.11ms max=324.89ms
    iterations.....................: 190    18.525024/s
    vus............................: 5      min=5        max=5
    vus_max........................: 5      min=5        max=5
exit code: 0
```
```text
$ k6 run -e P95_MS=5 03_thresholds_pass_fail.js
time="2026-11-18T19:21:59Z" level=info msg="rule under test: p(95) < 5 ms. Now check the exit code with: echo $?" source=console
    http_req_duration
    ✗ 'p(95)<5' p(95)=107.73ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    http_reqs
    ✓ 'count>100' count=374
    http_req_duration..............: avg=35.5ms   med=14.05ms  p(95)=107.73ms max=126ms   
    http_req_failed................: 0.00%  0 out of 374
    http_reqs......................: 374    36.285552/s
    iteration_duration.............: avg=271.75ms med=271.95ms p(95)=318.31ms max=328.89ms
    iterations.....................: 187    18.142776/s
    vus............................: 5      min=5        max=5
    vus_max........................: 5      min=5        max=5
time="2026-11-18T19:21:59Z" level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
exit code: 99
```

## 7.4 Threshold syntax, abortOnFail, delayAbortEval

```text
$ k6 run 04_threshold_syntax.js
    http_req_duration
    ✓ 'med<150' med=70.61ms
    ✓ 'p(95)<300' p(95)=119.46ms
    ✓ 'p(99)<500' p(99)=130.28ms
    ✓ 'max<2000' max=140.66ms
    ✓ 'p(95)<600' p(95)=119.46ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    orders
    ✓ 'count>=20' count=369
    ✓ 'rate>1' rate=18.180889/s
    queue_depth
    ✓ 'value<100' value=8
    orders.........................: 369    18.180889/s
    queue_depth....................: 8      min=0        max=10
    http_req_duration..............: avg=72.43ms  min=16.67ms  med=70.61ms  max=140.66ms p(90)=113.1ms  p(95)=119.46ms
    http_req_failed................: 0.00%  0 out of 369
    http_reqs......................: 369    18.180889/s
    iteration_duration.............: avg=273.16ms min=217.82ms med=271.25ms max=340.89ms p(90)=314.23ms p(95)=319.9ms 
    iterations.....................: 369    18.180889/s
    vus............................: 5      min=5        max=5 
    vus_max........................: 5      min=5        max=5 
exit code: 0
```
```text
$ k6 run -e SLOW=1 04_threshold_syntax.js
    http_req_duration
    ✗ 'med<150' med=1s
    ✗ 'p(95)<300' p(95)=1s
    ✗ 'p(99)<500' p(99)=1s
    ✓ 'max<2000' max=1s
    ✗ 'p(95)<600' p(95)=1s
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    orders
    ✓ 'count>=20' count=25
    ✓ 'rate>1' rate=4.167549/s
    queue_depth
    ✓ 'value<100' value=9
    orders.........................: 25     4.167549/s
    queue_depth....................: 9      min=0       max=10
    http_req_duration..............: avg=1s   min=1s   med=1s   max=1s   p(90)=1s   p(95)=1s  
    http_req_failed................: 0.00%  0 out of 25
    http_reqs......................: 25     4.167549/s
    iteration_duration.............: avg=1.2s min=1.2s med=1.2s max=1.2s p(90)=1.2s p(95)=1.2s
    iterations.....................: 20     3.334039/s
    vus............................: 5      min=5       max=5 
    vus_max........................: 5      min=5       max=5 
time="2026-11-18T19:22:25Z" level=error msg="thresholds on metrics 'http_req_duration' were crossed; at least one has abortOnFail enabled, stopping test prematurely"
exit code: 99
```

## 7.5 A threshold on checks

```text
$ k6 run 05_threshold_on_checks.js
    checks
    ✓ 'rate>0.99' rate=100.00%
      {check:pizza has a name}
      ✓ 'rate==1' rate=100.00%
      {flow:health}
      ✓ 'rate>0.95' rate=100.00%
      {flow:order}
      ✓ 'rate>0.999' rate=100.00%
    checks_total.......: 558     54.382208/s
    checks_succeeded...: 100.00% 558 out of 558
    checks_failed......: 0.00%   0 out of 558
    ✓ order status is 200
    ✓ pizza has a name
    ✓ health status is 200
    http_req_duration..............: avg=35.77ms  min=160.2µs  med=8.23ms   max=130.92ms p(90)=101.58ms p(95)=112.18ms
    http_req_failed................: 0.00%  0 out of 372
    http_reqs......................: 372    36.254805/s
    iteration_duration.............: avg=272.39ms min=216.36ms med=272.46ms max=332.51ms p(90)=313.18ms p(95)=317.27ms
    iterations.....................: 186    18.127403/s
    vus............................: 5      min=5        max=5
    vus_max........................: 5      min=5        max=5
exit code: 0
```
```text
$ k6 run -e ERROR_PERCENT=10 05_threshold_on_checks.js
    checks
    ✗ 'rate>0.99' rate=96.45%
      {check:pizza has a name}
      ✓ 'rate==1' rate=100.00%
      {flow:health}
      ✗ 'rate>0.95' rate=89.36%
      {flow:order}
      ✓ 'rate>0.999' rate=100.00%
    checks_total.......: 564    55.260947/s
    checks_succeeded...: 96.45% 544 out of 564
    checks_failed......: 3.54%  20 out of 564
    ✓ order status is 200
    ✓ pizza has a name
    ✗ health status is 200
      ↳  89% — ✓ 168 / ✗ 20
    http_req_duration..............: avg=34ms     min=146.46µs med=7.07ms   max=129.12ms p(90)=98.79ms  p(95)=107.73ms
    http_req_failed................: 5.31%  20 out of 376
    http_reqs......................: 376    36.840631/s
    iteration_duration.............: avg=268.78ms min=213.8ms  med=271.52ms max=329.61ms p(90)=308.99ms p(95)=314.15ms
    iterations.....................: 188    18.420316/s
    vus............................: 5      min=5         max=5
    vus_max........................: 5      min=5         max=5
time="2026-11-18T19:22:46Z" level=error msg="thresholds on metrics 'checks, checks{flow:health}' have been crossed"
exit code: 99
```

## 7.6 Custom metrics

```text
$ k6 run 06_custom_metrics.js
    order_flow_duration
    ✓ 'p(95)<400' p(95)=116.94ms
      {diet:vegetarian}
      ✓ 'p(95)<400' p(95)=107.49ms
    order_success
    ✓ 'rate>0.99' rate=100.00%
    orders_completed
    ✓ 'count>=30' count=122
    order_flow_duration............: avg=72.44ms  min=17ms     med=71.5ms   max=145ms    p(90)=111.9ms  p(95)=116.94ms
      { diet:vegetarian }..........: avg=68.28ms  min=27ms     med=69ms     max=112ms    p(90)=100.2ms  p(95)=107.49ms
    order_success..................: 100.00% 122 out of 122
    orders_completed...............: 122     7.976106/s
    http_req_duration..............: avg=36.16ms  min=2.12ms   med=15.1ms   max=142.72ms p(90)=99.11ms  p(95)=108.6ms 
    http_req_failed................: 0.00%   0 out of 244
    http_reqs......................: 244     15.952212/s
    iteration_duration.............: avg=373.09ms min=318.39ms med=372.28ms max=445.55ms p(90)=412.21ms p(95)=417.16ms
    iterations.....................: 122     7.976106/s
    vus............................: 3       min=3          max=3
    vus_max........................: 3       min=3          max=3
exit code: 0
```

## 7.7 System tags and custom tags

```text
$ k6 run --tag testid=demo-001 --out json=out.json 07_tags.js
    http_req_duration{type:api}
    ✓ 'p(95)<500' p(95)=26.88ms
    checks_total.......: 2       36.041786/s
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    ✓ status is 200
    pizza_calories.................: avg=637.5    min=600      med=637.5    max=675      p(90)=667.5    p(95)=671.25  
      { dough:Thin }...............: avg=0        min=0        med=0        max=0        p(90)=0        p(95)=0       
    http_req_duration..............: avg=9.07ms   min=344.18µs med=945.07µs max=26.99ms  p(90)=25.93ms  p(95)=26.46ms 
      { customer:returning }.......: avg=945.07µs min=905.51µs med=945.07µs max=984.64µs p(90)=976.72µs p(95)=980.68µs
      { type:api }.................: avg=25.93ms  min=24.86ms  med=25.93ms  max=26.99ms  p(90)=26.78ms  p(95)=26.88ms 
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      108.125359/s
    iteration_duration.............: avg=27.67ms  min=26.85ms  med=27.67ms  max=28.5ms   p(90)=28.33ms  p(95)=28.42ms 
    iterations.....................: 2      36.041786/s
exit code: 0
```
```text
$ python3 ../support/series_count.py out.json --tags http_req_duration
tags on the first http_req_duration sample:
  expected_response    'true'
  feature              'recommendation'
  group                ''
  method               'POST'
  name                 'http://localhost:18033/api/pizza'
  proto                'HTTP/1.1'
  scenario             'default'
  status               '200'
  testid               'demo-001'
  type                 'api'
  url                  'http://localhost:18033/api/pizza'
```
```text
$ python3 ../support/series_count.py out.json --tags checks
tags on the first checks sample:
  check                'status is 200'
  feature              'recommendation'
  group                ''
  scenario             'default'
  testid               'demo-001'
```
```text
$ python3 ../support/series_count.py out.json --tags pizza_calories
tags on the first pizza_calories sample:
  dough                'Stuffed'
  group                ''
  scenario             'default'
  testid               'demo-001'
```
```text
$ jq -c 'select(.type=="Point" and .metric=="http_reqs") | .data.tags | {name, group, customer}' out.json
{"name":"http://localhost:18033/api/pizza","group":"","customer":null}
{"name":"http://localhost:18033/api/ratings","group":"::ratings","customer":"returning"}
{"name":"http://localhost:18033/api/quotes","group":"","customer":null}
{"name":"http://localhost:18033/api/pizza","group":"","customer":null}
{"name":"http://localhost:18033/api/ratings","group":"::ratings","customer":"returning"}
{"name":"http://localhost:18033/api/quotes","group":"","customer":null}
```

## 7.8 Thresholds per tag, per URL, per scenario

```text
$ k6 run 08_thresholds_per_tag.js
    http_req_duration
    ✓ 'p(95)<1000' p(95)=500.75ms
      {method:POST}
      ✓ 'p(95)<300' p(95)=112.35ms
      {scenario:reports}
      ✓ 'p(95)<1000' p(95)=501.5ms
      {scenario:shoppers,method:POST}
      ✓ 'p(95)<300' p(95)=112.35ms
      {scenario:shoppers}
      ✓ 'p(95)<300' p(95)=109.5ms
      {type:api}
      ✓ 'p(95)<300' p(95)=112.35ms
      {url:http://localhost:18033/api/quotes}
      ✓ 'p(95)<100' p(95)=4.26ms
    http_reqs{status:500}
    ✓ 'count<1' count=0
    http_req_duration.............................: avg=74.07ms  min=363.42µs med=24.12ms  max=501.56ms p(90)=113.79ms p(95)=500.75ms
      { method:POST }.............................: avg=66.96ms  min=14.53ms  med=65.45ms  max=120.17ms p(90)=109.52ms p(95)=112.35ms
      { scenario:reports,type:slow }..............: avg=500.92ms min=500.34ms med=500.82ms max=501.56ms p(90)=501.36ms p(95)=501.5ms 
      { scenario:reports }........................: avg=500.92ms min=500.34ms med=500.82ms max=501.56ms p(90)=501.36ms p(95)=501.5ms 
      { scenario:shoppers,method:POST }...........: avg=66.96ms  min=14.53ms  med=65.45ms  max=120.17ms p(90)=109.52ms p(95)=112.35ms
      { scenario:shoppers }.......................: avg=34.05ms  min=363.42µs med=14.43ms  max=120.17ms p(90)=101.76ms p(95)=109.5ms 
      { type:api }................................: avg=66.96ms  min=14.53ms  med=65.45ms  max=120.17ms p(90)=109.52ms p(95)=112.35ms
      { url:http://localhost:18033/api/quotes }...: avg=1.14ms   min=363.42µs med=541.4µs  max=14.33ms  p(90)=1.53ms   p(95)=4.26ms  
    http_req_failed...............................: 0.00%  0 out of 245
    http_reqs.....................................: 245    23.328969/s
      { status:500 }..............................: 0      0/s
    iteration_duration............................: avg=389.76ms min=315.72ms med=376.26ms max=501.64ms p(90)=500.88ms p(95)=501.27ms
    iterations....................................: 133    12.664297/s
    vus...........................................: 5      min=5        max=5
    vus_max.......................................: 8      min=8        max=8
exit code: 0
```

## 7.9 The URL grouping problem

```text
$ k6 run -e FIX=none --out json=none.json 09_url_grouping.js
    http_req_duration{name:GET /api/pizza/:id}
    ✓ 'p(95)<300' p(95)=0s
    http_reqs{name:GET /api/pizza/:id}
    ✗ 'count>=100' count=0
    checks_total.......: 392     30.779057/s
    checks_succeeded...: 100.00% 392 out of 392
    checks_failed......: 0.00%   0 out of 392
    ✓ pizza found
    http_req_duration...............: avg=8.21ms   min=1.11ms   med=2.37ms   max=112.31ms p(90)=3.76ms   p(95)=56.33ms 
      { name:GET /api/pizza/:id }...: avg=0s       min=0s       med=0s       max=0s       p(90)=0s       p(95)=0s      
    http_req_failed.................: 0.00%  0 out of 432
    http_reqs.......................: 432    33.919778/s
      { name:GET /api/pizza/:id }...: 0      0/s
    iteration_duration..............: avg=102.93ms min=101.27ms med=102.86ms max=106.6ms  p(90)=103.83ms p(95)=104.02ms
    iterations......................: 392    30.779057/s
    vus.............................: 4      min=0        max=4
    vus_max.........................: 4      min=4        max=4
time="2026-11-18T19:23:25Z" level=error msg="thresholds on metrics 'http_reqs{name:GET /api/pizza/:id}' have been crossed"
exit code: 99
```
```text
$ python3 ../support/series_count.py none.json
metric                       time series  distinct name tags
checks                                 1                   -
data_received                          2                   -
data_sent                              2                   -
http_req_blocked                      41                  41
http_req_connecting                   41                  41
http_req_duration                     41                  41
http_req_failed                       41                  41
http_req_receiving                    41                  41
http_req_sending                      41                  41
http_req_tls_handshaking              41                  41
http_req_waiting                      41                  41
http_reqs                             41                  41
iteration_duration                     1                   -
iterations                             1                   -
vus                                    1                   -
vus_max                                1                   -
TOTAL                                378
```
```text
$ k6 run -e FIX=name --out json=name.json 09_url_grouping.js
    http_req_duration{name:GET /api/pizza/:id}
    ✓ 'p(95)<300' p(95)=3.07ms
    http_reqs{name:GET /api/pizza/:id}
    ✓ 'count>=100' count=392
    checks_total.......: 392     30.159851/s
    checks_succeeded...: 100.00% 392 out of 392
    checks_failed......: 0.00%   0 out of 392
    ✓ pizza found
    http_req_duration...............: avg=8.69ms   min=1.07ms   med=2.22ms   max=114.66ms p(90)=3.5ms    p(95)=73.26ms 
      { name:GET /api/pizza/:id }...: avg=2.11ms   min=1.07ms   med=2.06ms   max=3.61ms   p(90)=2.91ms   p(95)=3.07ms  
    http_req_failed.................: 0.00%  0 out of 432
    http_reqs.......................: 432    33.237387/s
      { name:GET /api/pizza/:id }...: 392    30.159851/s
    iteration_duration..............: avg=102.69ms min=101.23ms med=102.69ms max=104.47ms p(90)=103.58ms p(95)=103.88ms
    iterations......................: 392    30.159851/s
    vus.............................: 4      min=0        max=4
    vus_max.........................: 4      min=4        max=4
exit code: 0
```
```text
$ python3 ../support/series_count.py name.json
metric                       time series  distinct name tags
checks                                 1                   -
data_received                          2                   -
data_sent                              2                   -
http_req_blocked                       2                   2
http_req_connecting                    2                   2
http_req_duration                      2                   2
http_req_failed                        2                   2
http_req_receiving                     2                   2
http_req_sending                       2                   2
http_req_tls_handshaking               2                   2
http_req_waiting                       2                   2
http_reqs                              2                   2
iteration_duration                     1                   -
iterations                             1                   -
vus                                    1                   -
vus_max                                1                   -
TOTAL                                 27
```
```text
$ k6 run -e FIX=template --out json=template.json 09_url_grouping.js
    http_req_duration{name:${}/api/pizza/${}}
    ✓ 'p(95)<300' p(95)=3.47ms
    http_reqs{name:${}/api/pizza/${}}
    ✓ 'count>=100' count=392
    checks_total.......: 392     30.448926/s
    checks_succeeded...: 100.00% 392 out of 392
    checks_failed......: 0.00%   0 out of 392
    ✓ pizza found
    http_req_duration..............: avg=8.5ms    min=1.15ms  med=2.31ms   max=114.96ms p(90)=4.55ms   p(95)=63.03ms 
      { name:${}/api/pizza/${} }...: avg=2.27ms   min=1.15ms  med=2.2ms    max=5.41ms   p(90)=3.1ms    p(95)=3.47ms  
    http_req_failed................: 0.00%  0 out of 432
    http_reqs......................: 432    33.55596/s
      { name:${}/api/pizza/${} }...: 392    30.448926/s
    iteration_duration.............: avg=102.91ms min=101.4ms med=102.76ms max=106.24ms p(90)=103.89ms p(95)=104.29ms
    iterations.....................: 392    30.448926/s
    vus............................: 4      min=0        max=4
    vus_max........................: 4      min=4        max=4
exit code: 0
```
```text
$ python3 ../support/series_count.py template.json
metric                       time series  distinct name tags
checks                                 1                   -
data_received                          2                   -
data_sent                              2                   -
http_req_blocked                       2                   2
http_req_connecting                    2                   2
http_req_duration                      2                   2
http_req_failed                        2                   2
http_req_receiving                     2                   2
http_req_sending                       2                   2
http_req_tls_handshaking               2                   2
http_req_waiting                       2                   2
http_reqs                              2                   2
iteration_duration                     1                   -
iterations                             1                   -
vus                                    1                   -
vus_max                                1                   -
TOTAL                                 27
```

## 7.10 Groups, group_duration, async groups

```text
$ k6 version; k6 features
k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)
FEATURE                LIFECYCLE      DESCRIPTION
async-metric-context   Experimental   Propagate metric context through asynchronous operations
freeze-env             Experimental   Freeze __ENV object to prevent modifications from JS code
merge-run-tags         Experimental   Merge run tags across config layers instead of replacing
native-histograms      Experimental   Use native histograms for trend metrics
native-tracing         Experimental   Trace the test run, scenarios, VUs and iterations as spans
```
```text
$ k6 run 10_groups_async.js
    group_duration{group:::browse}
    ✓ 'avg<500' avg=105.32ms
    group_duration{group:::order}
    ✓ 'avg<1000' avg=4.05ms
    checks_total.......: 3       9.134102/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ got a pizza
    http_req_duration..............: avg=27.2ms   min=371.83µs med=1.92ms   max=115.59ms p(90)=107.42ms p(95)=112.26ms
    http_req_failed................: 0.00%  0 out of 12
    http_reqs......................: 12     36.536408/s
      { group:::browse }...........: 6      18.268204/s
      { group:::order::rate }......: 3      9.134102/s
      { group:::order }............: 3      9.134102/s
    iteration_duration.............: avg=109.43ms min=93.9ms   med=114.01ms max=120.37ms p(90)=119.1ms  p(95)=119.74ms
    iterations.....................: 3      9.134102/s
exit code: 0
```
```text
$ k6 run -e MODE=then 10_groups_async.js
    group_duration{group:::browse}
    ✓ 'avg<500' avg=70.07ms
    group_duration{group:::order}
    ✓ 'avg<1000' avg=30.7µs
    checks_total.......: 3       3.68121/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ got a pizza
    http_req_duration..............: avg=67.74ms  min=379.64µs med=17.27ms  max=200.79ms p(90)=200.6ms  p(95)=200.69ms
    http_req_failed................: 0.00%  0 out of 12
    http_reqs......................: 12     14.72484/s
      { group:::browse }...........: 6      7.36242/s
      { group:::order::rate }......: 0      0/s
      { group:::order }............: 3      3.68121/s
    iteration_duration.............: avg=271.59ms min=235.64ms med=268.77ms max=310.36ms p(90)=302.04ms p(95)=306.2ms 
    iterations.....................: 3      3.68121/s
exit code: 0
```
```text
$ k6 run -e MODE=then --features async-metric-context 10_groups_async.js
time="2026-11-18T19:23:52Z" level=info msg="Experimental feature enabled" feature=async-metric-context lifecycle=experimental
    group_duration{group:::browse}
    ✓ 'avg<500' avg=91.09ms
    group_duration{group:::order}
    ✓ 'avg<1000' avg=33.44µs
    checks_total.......: 3       3.418407/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ got a pizza
    http_req_duration..............: avg=72.96ms  min=373.36µs med=41.6ms   max=200.76ms p(90)=200.71ms p(95)=200.73ms
    http_req_failed................: 0.00%  0 out of 12
    http_reqs......................: 12     13.673629/s
      { group:::browse }...........: 6      6.836814/s
      { group:::order::rate }......: 0      0/s
      { group:::order }............: 6      6.836814/s
    iteration_duration.............: avg=292.48ms min=284.46ms med=285.62ms max=307.35ms p(90)=303.01ms p(95)=305.18ms
    iterations.....................: 3      3.418407/s
exit code: 0
```
```text
$ k6 run -e MODE=await --features async-metric-context 10_groups_async.js
time="2026-11-18T19:23:53Z" level=info msg="Experimental feature enabled" feature=async-metric-context lifecycle=experimental
    group_duration{group:::browse}
    ✓ 'avg<500' avg=61.13ms
    group_duration{group:::order}
    ✓ 'avg<1000' avg=201.49ms
    checks_total.......: 3       3.806161/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ got a pizza
    http_req_duration..............: avg=65.52ms  min=401.09µs med=16.13ms  max=200.89ms p(90)=200.81ms p(95)=200.84ms
    http_req_failed................: 0.00%  0 out of 12
    http_reqs......................: 12     15.224645/s
      { group:::browse }...........: 6      7.612323/s
      { group:::order::rate }......: 0      0/s
      { group:::order }............: 6      7.612323/s
    iteration_duration.............: avg=262.67ms min=234.53ms med=250.94ms max=302.54ms p(90)=292.22ms p(95)=297.38ms
    iterations.....................: 3      3.806161/s
exit code: 0
```
```text
$ k6 run -e MODE=await 10_groups_async.js
time="2026-11-18T19:23:54Z" level=error msg="Uncaught (in promise) GoError: group() does not support async functions as arguments unless the async-metric-context experimental feature is enabled (pass --features
time="2026-11-18T19:23:54Z" level=error msg="Uncaught (in promise) GoError: group() does not support async functions as arguments unless the async-metric-context experimental feature is enabled (pass --features
    group_duration{group:::browse}
    ✓ 'avg<500' avg=64.33ms
    group_duration{group:::order}
    ✓ 'avg<1000' avg=0s
    checks_total.......: 3       15.495122/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ got a pizza
    http_req_duration..............: avg=31.99ms min=352.47µs med=20ms    max=96.89ms p(90)=75.59ms p(95)=86.24ms
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      30.990244/s
      { group:::browse }...........: 6      30.990244/s
      { group:::order::rate }......: 0      0/s
      { group:::order }............: 0      0/s
    iteration_duration.............: avg=64.43ms min=40.04ms  med=55.79ms max=97.45ms p(90)=89.12ms p(95)=93.29ms
    iterations.....................: 3      15.495122/s
exit code: 0
```

## 7.11 Aborting a test from code

```text
$ k6 run 11_abort_from_code.js
time="2026-11-18T19:24:09Z" level=info msg="teardown ran after 15.2 s" source=console
    checks_total.......: 300     19.787311/s
    checks_succeeded...: 100.00% 300 out of 300
    checks_failed......: 0.00%   0 out of 300
    ✓ status is 200
    http_req_duration..............: avg=1.28ms   min=397.62µs med=1.03ms   max=6.92ms   p(90)=2.03ms   p(95)=3.19ms  
    http_req_failed................: 0.00%  0 out of 301
    http_reqs......................: 301    19.853269/s
    iteration_duration.............: avg=202.02ms min=200.72ms med=201.82ms max=207.91ms p(90)=202.96ms p(95)=203.95ms
    iterations.....................: 300    19.787311/s
    vus............................: 4      min=4        max=4
    vus_max........................: 4      min=4        max=4
exit code: 0
```
```text
$ k6 run -e BASE_URL=http://localhost:18099 11_abort_from_code.js
time="2026-11-18T19:24:09Z" level=warning msg="Request Failed" error="Get \"http://localhost:18099/ready\": dial tcp 127.0.0.1:18099: connect: connection refused"
    http_req_duration...: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
    http_req_failed.....: 100.00% 1 out of 1
    http_reqs...........: 1       939.743638/s
time="2026-11-18T19:24:09Z" level=error msg="test aborted: target http://localhost:18099 is not ready (status 0). Not starting the load."
exit code: 108
```
```text
$ k6 run -e BREAK_AFTER=20 11_abort_from_code.js
time="2026-11-18T19:24:10Z" level=error msg="GoError: iteration stopped: status 500\n\tat go.k6.io/k6/v2/internal/js/modules/k6.(*K6).Fail-fm (native)\n\tat default (file:///home/ubuntu/k6c/a3/sections/07-metri
time="2026-11-18T19:24:10Z" level=error msg="GoError: iteration stopped: status 500\n\tat go.k6.io/k6/v2/internal/js/modules/k6.(*K6).Fail-fm (native)\n\tat default (file:///home/ubuntu/k6c/a3/sections/07-metri
time="2026-11-18T19:24:10Z" level=info msg="teardown ran after 1.0 s" source=console
    checks_total.......: 35     34.301839/s
    checks_succeeded...: 57.14% 20 out of 35
    checks_failed......: 42.85% 15 out of 35
    ✗ status is 200
      ↳  57% — ✓ 20 / ✗ 15
    http_req_duration..............: avg=1.25ms  min=279.7µs  med=1.22ms   max=2.76ms   p(90)=1.89ms p(95)=2.44ms  
    http_req_failed................: 41.66% 15 out of 36
    http_reqs......................: 36     35.281891/s
    iteration_duration.............: avg=116.1ms min=370.71µs med=200.91ms max=204.09ms p(90)=203ms  p(95)=203.54ms
    iterations.....................: 35     34.301839/s
    vus............................: 4      min=4        max=4
    vus_max........................: 4      min=4        max=4
time="2026-11-18T19:24:10Z" level=error msg="test aborted: VU 4: 5 errors in a row, last status 500. Stopping. at default (file:///home/ubuntu/k6c/a3/sections/07-metrics-thresholds/final/11_abort_from_code.js:5
exit code: 108
```

## 7.12 From SLO to thresholds

```text
$ k6 run 12_slo_to_thresholds.js
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{slo:browse}
    ✓ 'p(95)<200' p(95)=7.68ms
    ✓ 'p(99)<500' p(99)=13.29ms
    http_req_duration{slo:order}
    ✓ 'p(95)<400' p(95)=120.37ms
    ✓ 'p(99)<800' p(99)=122.73ms
    http_req_failed{slo:browse}
    ✓ 'rate<0.0050' rate=0.00%
    ✓ 'rate<0.0500' rate=0.00%
    http_req_failed{slo:order}
    ✓ 'rate<0.0010' rate=0.00%
    ✓ 'rate<0.0100' rate=0.00%
    http_reqs
    ✓ 'count>=300' count=377
    slo_good_requests{slo:browse}
    ✓ 'rate>0.95' rate=100.00%
    slo_good_requests{slo:order}
    ✓ 'rate>0.95' rate=100.00%
    slo_good_requests..............: 100.00% 377 out of 377
      { slo:browse }...............: 100.00% 301 out of 301
      { slo:order }................: 100.00% 76 out of 76
    http_req_duration..............: avg=17.21ms min=413.75µs med=1.03ms   max=124.32ms p(90)=80.88ms  p(95)=100.1ms 
      { slo:browse }...............: avg=1.74ms  min=413.75µs med=854.91µs max=18.61ms  p(90)=3.28ms   p(95)=7.68ms  
      { slo:order }................: avg=78.49ms min=21.24ms  med=80.88ms  max=124.32ms p(90)=113.69ms p(95)=120.37ms
    http_req_failed................: 0.00%   0 out of 377
      { slo:browse }...............: 0.00%   0 out of 301
      { slo:order }................: 0.00%   0 out of 76
    http_reqs......................: 377     25.044692/s
    dropped_iterations.............: 0       0/s
    iteration_duration.............: avg=17.41ms min=514.02µs med=1.21ms   max=124.56ms p(90)=81.07ms  p(95)=100.28ms
    iterations.....................: 377     25.044692/s
    vus............................: 0       min=0          max=0 
    vus_max........................: 20      min=20         max=20
exit code: 0
```
```text
$ k6 run -e DEGRADE=1 12_slo_to_thresholds.js
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{slo:browse}
    ✓ 'p(95)<200' p(95)=1.5ms
    ✓ 'p(99)<500' p(99)=2.13ms
    http_req_duration{slo:order}
    ✗ 'p(95)<400' p(95)=602.15ms
    ✓ 'p(99)<800' p(99)=602.42ms
    http_req_failed{slo:browse}
    ✓ 'rate<0.0050' rate=0.00%
    ✓ 'rate<0.0500' rate=0.00%
    http_req_failed{slo:order}
    ✓ 'rate<0.0010' rate=0.00%
    ✓ 'rate<0.0100' rate=0.00%
    http_reqs
    ✓ 'count>=300' count=376
    slo_good_requests{slo:browse}
    ✓ 'rate>0.95' rate=100.00%
    slo_good_requests{slo:order}
    ✗ 'rate>0.95' rate=0.00%
    slo_good_requests..............: 79.78%  300 out of 376
      { slo:browse }...............: 100.00% 300 out of 300
      { slo:order }................: 0.00%   0 out of 76
    http_req_duration..............: avg=122.15ms min=360.91µs med=793.39µs max=602.88ms p(90)=601.08ms p(95)=601.43ms
      { slo:browse }...............: avg=810.77µs min=360.91µs med=684.38µs max=4.43ms   p(90)=1.28ms   p(95)=1.5ms   
      { slo:order }................: avg=601.14ms min=600.34ms med=601.08ms max=602.88ms p(90)=601.97ms p(95)=602.15ms
    http_req_failed................: 0.00%   0 out of 376
      { slo:browse }...............: 0.00%   0 out of 300
      { slo:order }................: 0.00%   0 out of 76
    http_reqs......................: 376     24.099112/s
    dropped_iterations.............: 0       0/s
    iteration_duration.............: avg=122.31ms min=437.44µs med=936.77µs max=603.01ms p(90)=601.24ms p(95)=601.56ms
    iterations.....................: 376     24.099112/s
    vus............................: 3       min=3          max=3 
    vus_max........................: 20      min=20         max=20
time="2026-11-18T19:24:41Z" level=error msg="thresholds on metrics 'http_req_duration{slo:order}, slo_good_requests{slo:order}' have been crossed"
exit code: 99
```

## Assignment solution

```text
$ k6 run solution.js
    checks
    ✓ 'rate>0.99' rate=100.00%
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{flow:rate}
    ✓ 'p(95)<200' p(95)=4.33ms
    http_req_duration{flow:read}
    ✓ 'p(95)<100' p(95)=1.95ms
    http_req_duration{flow:recommend}
    ✓ 'p(95)<300' p(95)=112.8ms
    ✓ 'p(99)<600' p(99)=119.85ms
    http_req_failed
    ✓ 'rate<0.20' rate=0.00%
      {flow:rate}
      ✓ 'rate<0.0010' rate=0.00%
      {flow:read}
      ✓ 'rate<0.0050' rate=0.00%
      {flow:recommend}
      ✓ 'rate<0.0050' rate=0.00%
    iterations
    ✓ 'count>=190' count=201
    order_duration
    ✓ 'p(95)<600' p(95)=118ms
    order_ok
    ✓ 'rate>0.99' rate=100.00%
    checks_total.......: 603     30.00028/s
    checks_succeeded...: 100.00% 603 out of 603
    checks_failed......: 0.00%   0 out of 603
    ✓ recommend is 200
    ✓ read is 200
    ✓ rate is 201
    order_duration.................: avg=72.23ms min=17ms     med=72ms    max=143ms    p(90)=112ms    p(95)=118ms  
    order_ok.......................: 100.00% 201 out of 201
    http_req_duration..............: avg=23.96ms min=584.73µs med=2.68ms  max=135.45ms p(90)=86.4ms   p(95)=105.2ms
      { flow:rate }................: avg=2.91ms  min=2ms      med=2.66ms  max=6.76ms   p(90)=3.97ms   p(95)=4.33ms 
      { flow:read }................: avg=1.35ms  min=897.65µs med=1.21ms  max=9.83ms   p(90)=1.78ms   p(95)=1.95ms 
      { flow:recommend }...........: avg=67.73ms min=12.8ms   med=67.59ms max=135.45ms p(90)=107.5ms  p(95)=112.8ms
    http_req_failed................: 0.00%   0 out of 604
      { flow:rate }................: 0.00%   0 out of 201
      { flow:read }................: 0.00%   0 out of 201
      { flow:recommend }...........: 0.00%   0 out of 201
    http_reqs......................: 604     30.050032/s
    dropped_iterations.............: 0       0/s
    iteration_duration.............: avg=72.32ms min=16.73ms  med=71.94ms max=143.09ms p(90)=112.76ms p(95)=117.6ms
    iterations.....................: 201     10.000093/s
    vus............................: 0       min=0          max=1 
    vus_max........................: 10      min=10         max=10
exit code: 0
```
```text
$ k6 run -e BREAK=1 solution.js
    checks
    ✗ 'rate>0.99' rate=91.54%
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{flow:rate}
    ✓ 'p(95)<200' p(95)=4.35ms
    http_req_duration{flow:read}
    ✓ 'p(95)<100' p(95)=1.92ms
    http_req_duration{flow:recommend}
    ✓ 'p(95)<300' p(95)=108.53ms
    ✓ 'p(99)<600' p(99)=113.53ms
    http_req_failed
    ✓ 'rate<0.20' rate=8.44%
      {flow:rate}
      ✓ 'rate<0.0010' rate=0.00%
      {flow:read}
      ✗ 'rate<0.0050' rate=25.37%
      {flow:recommend}
      ✓ 'rate<0.0050' rate=0.00%
    iterations
    ✓ 'count>=190' count=201
    order_duration
    ✓ 'p(95)<600' p(95)=114ms
    order_ok
    ✗ 'rate>0.99' rate=74.62%
    checks_total.......: 603    30.087451/s
    checks_succeeded...: 91.54% 552 out of 603
    checks_failed......: 8.45%  51 out of 603
    ✓ recommend is 200
    ✗ read is 200
      ↳  74% — ✓ 150 / ✗ 51
    ✓ rate is 201
    order_duration.................: avg=72.01ms min=17ms     med=72ms    max=121ms    p(90)=109ms    p(95)=114ms   
    order_ok.......................: 74.62% 150 out of 201
    http_req_duration..............: avg=23.88ms min=151.38µs med=2.92ms  max=116.23ms p(90)=83.54ms  p(95)=98.78ms 
      { flow:rate }................: avg=3.15ms  min=2.51ms   med=2.91ms  max=6.87ms   p(90)=4.05ms   p(95)=4.35ms  
      { flow:read }................: avg=1.04ms  min=151.38µs med=1.11ms  max=3.25ms   p(90)=1.71ms   p(95)=1.92ms  
      { flow:recommend }...........: avg=67.56ms min=13.84ms  med=68.38ms max=116.23ms p(90)=103.17ms p(95)=108.53ms
    http_req_failed................: 8.44%  51 out of 604
      { flow:rate }................: 0.00%  0 out of 201
      { flow:read }................: 25.37% 51 out of 201
      { flow:recommend }...........: 0.00%  0 out of 201
    http_reqs......................: 604    30.137348/s
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=72.07ms min=16.9ms   med=72.63ms max=120.87ms p(90)=108.82ms p(95)=113.74ms
    iterations.....................: 201    10.02915/s
    vus............................: 1      min=0          max=1 
    vus_max........................: 10     min=10         max=10
time="2026-11-18T19:25:22Z" level=error msg="thresholds on metrics 'checks, http_req_failed{flow:read}, order_ok' have been crossed"
exit code: 99
```
```text
$ k6 run -e BASE_URL=http://localhost:18099 solution.js
time="2026-11-18T19:25:22Z" level=warning msg="Request Failed" error="Get \"http://localhost:18099/ready\": dial tcp 127.0.0.1:18099: connect: connection refused"
    checks
    ✓ 'rate>0.99' rate=0.00%
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{flow:rate}
    ✓ 'p(95)<200' p(95)=0s
    http_req_duration{flow:read}
    ✓ 'p(95)<100' p(95)=0s
    http_req_duration{flow:recommend}
    ✓ 'p(95)<300' p(95)=0s
    ✓ 'p(99)<600' p(99)=0s
    http_req_failed
    ✗ 'rate<0.20' rate=100.00%
      {flow:rate}
      ✓ 'rate<0.0010' rate=0.00%
      {flow:read}
      ✓ 'rate<0.0050' rate=0.00%
      {flow:recommend}
      ✓ 'rate<0.0050' rate=0.00%
    iterations
    ✗ 'count>=190' count=0
    order_duration
    ✓ 'p(95)<600' p(95)=0s
    order_ok
    ✓ 'rate>0.99' rate=0.00%
    checks_total.......: 0     0/s
    checks_succeeded...: 0.00% 0 out of 0
    checks_failed......: 0.00% 0 out of 0
    order_duration.........: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
    order_ok...............: 0.00%   0 out of 0
    http_req_duration......: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
      { flow:rate }........: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
      { flow:read }........: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
      { flow:recommend }...: avg=0s min=0s med=0s max=0s p(90)=0s p(95)=0s
    http_req_failed........: 100.00% 1 out of 1
      { flow:rate }........: 0.00%   0 out of 0
      { flow:read }........: 0.00%   0 out of 0
      { flow:recommend }...: 0.00%   0 out of 0
    http_reqs..............: 1       1293.32309/s
    dropped_iterations.....: 0       0/s
    iterations.............: 0       0/s
time="2026-11-18T19:25:22Z" level=error msg="test aborted: http://localhost:18099 is not ready (status 0)"
exit code: 108
```

## Same script against the shared QuickPizza on 3333 (default BASE_URL)

```text
$ k6 run 03_thresholds_pass_fail.js
time="2026-11-18T19:25:32Z" level=info msg="rule under test: p(95) < 500 ms. Now check the exit code with: echo $?" source=console
    http_req_duration
    ✓ 'p(95)<500' p(95)=110.23ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    http_reqs
    ✓ 'count>100' count=362
    http_req_duration..............: avg=39.42ms  med=20.36ms  p(95)=110.23ms max=150.42ms
    http_req_failed................: 0.00%  0 out of 362
    http_reqs......................: 362    35.282709/s
    iteration_duration.............: avg=279.58ms med=282.76ms p(95)=327.48ms max=356.02ms
    iterations.....................: 181    17.641354/s
    vus............................: 5      min=5        max=5
    vus_max........................: 5      min=5        max=5
exit code: 0
```


## Lane 5 rehearsal on the lane-5 box (k6 v2.4.0, 2026-11-19), after the code change below

Change: `01_builtin_http_metrics.js` no longer has the three empty thresholds. On v2.4 they did NOT make the
compact summary print http_req_connecting / waiting / receiving (no THRESHOLDS block either); the lesson now
uses `--summary-mode full`, which prints every phase metric. Header lesson numbers were removed in every file.

```text
$ k6 run --summary-mode full 01_builtin_http_metrics.js
time="2026-11-19T00:07:28Z" level=info msg="1 first request        blocked=    0.37 connecting=    0.10 tls=    0.00 sending=    0.04 waiting=    0.75 receiving=    0.08 | duration=    0.86" source=console
time="2026-11-19T00:07:28Z" level=info msg="2 reused connection    blocked=    0.00 connecting=    0.00 tls=    0.00 sending=    0.01 waiting=    0.40 receiving=    0.04 | duration=    0.46" source=console
time="2026-11-19T00:07:29Z" level=info msg="3 slow server          blocked=    0.00 connecting=    0.00 tls=    0.00 sending=    0.01 waiting=  300.52 receiving=    0.09 | duration=  300.62" source=console
time="2026-11-19T00:07:29Z" level=info msg="4 large response       blocked=    0.01 connecting=    0.00 tls=    0.00 sending=    0.02 waiting=    4.64 receiving=    4.65 | duration=    9.30" source=console
time="2026-11-19T00:07:29Z" level=info msg="sending + waiting + receiving = 9.30 ms, duration = 9.30 ms" source=console
  █ TOTAL RESULTS 
    HTTP
    http_req_blocked...............: min=2.61µs   avg=95.57µs  max=371.99µs
    http_req_connecting............: min=0s       avg=26.1µs   max=104.4µs 
    http_req_duration..............: min=457.02µs avg=77.8ms   max=300.61ms
      { expected_response:true }...: min=457.02µs avg=77.8ms   max=300.61ms
    http_req_failed................: 0.00%  0 out of 4
    http_req_receiving.............: min=40.3µs   avg=1.21ms   max=4.64ms  
    http_req_sending...............: min=7.23µs   avg=18.7µs   max=38.2µs  
    http_req_tls_handshaking.......: min=0s       avg=0s       max=0s      
    http_req_waiting...............: min=403.51µs avg=76.57ms  max=300.51ms
    http_reqs......................: 4      12.802493/s
    EXECUTION
    iteration_duration.............: min=312.31ms avg=312.31ms max=312.31ms
    iterations.....................: 1      3.200623/s
    NETWORK
    data_received..................: 2.0 MB 6.4 MB/s
    data_sent......................: 330 B  1.1 kB/s
exit code: 0
```

```text
$ k6 run --tag testid=demo-001 --out json=out.json 07_tags.js
  █ THRESHOLDS 
    http_req_duration{type:api}
    ✓ 'p(95)<500' p(95)=57.58ms
  █ TOTAL RESULTS 
    checks_total.......: 2       24.577177/s
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    ✓ status is 200
    CUSTOM
    pizza_calories.................: avg=562.5   min=525      med=562.5   max=600     p(90)=592.5   p(95)=596.25 
      { dough:Thin }...............: avg=600     min=600      med=600     max=600     p(90)=600     p(95)=600    
    HTTP
    http_req_duration..............: avg=13.35ms min=334.21µs med=1ms     max=59.68ms p(90)=38.65ms p(95)=49.17ms
      { customer:returning }.......: avg=1ms     min=937.11µs med=1ms     max=1.07ms  p(90)=1.05ms  p(95)=1.06ms 
      { expected_response:true }...: avg=13.35ms min=334.21µs med=1ms     max=59.68ms p(90)=38.65ms p(95)=49.17ms
      { type:api }.................: avg=38.65ms min=17.63ms  med=38.65ms max=59.68ms p(90)=55.47ms p(95)=57.58ms
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      73.731532/s
    EXECUTION
    iteration_duration.............: avg=40.62ms min=19.92ms  med=40.62ms max=61.31ms p(90)=57.17ms p(95)=59.24ms
    iterations.....................: 2      24.577177/s
    NETWORK
    data_received..................: 6.4 kB 79 kB/s
    data_sent......................: 744 B  9.1 kB/s
exit code: 0
```
