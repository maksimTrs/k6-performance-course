# RUNLOG: Section 6, workload modelling

Every block below is a real command and its real output from the build box (k6 v2.4.0, linux/amd64, 16 vCPU),
recorded on 2026-11-18 by one script that ran all lessons in order. Output is filtered only to drop blank lines,
the banner, the data_sent / data_received lines and the `expected_response:true` sub-lines. Long lines are cut at 210 characters.

- Delay server: `node support/delay_server.js` on port 18030.
- QuickPizza: the scripts default to the shared instance on 3333. That instance was under load from other
  course builds while this was recorded (POST /api/pizza took up to 16 s and returned 500s), so the numbers here
  come from a second QuickPizza container of the same image on port 18033 (`-e BASE_URL=http://localhost:18033`,
  not shown in the commands). On a quiet machine the default port gives the same picture.
- SlowShop: the shared instance on 8081.

## 6.1 Closed vs open models (delay server, /queue, 4 workers)

```text
$ k6 run -e MODEL=closed -e SERVICE_MS=100 01_closed_vs_open.js
time="2026-11-18T19:15:06Z" level=info msg="model=closed  server capacity=40 req/s  we want 30 req/s" source=console
time="2026-11-18T19:15:26Z" level=info msg="server received=600  longest line=6  most in flight=10" source=console
    checks_total.......: 600     29.578327/s
    checks_succeeded...: 100.00% 600 out of 600
    checks_failed......: 0.00%   0 out of 600
    ✓ status is 200
    http_req_duration..............: avg=101.54ms med=100.66ms p(95)=101.69ms max=301.66ms
    http_req_failed................: 0.00%  0 out of 603
    http_reqs......................: 603    29.726219/s
    iteration_duration.............: avg=335.72ms med=334.28ms p(95)=335.68ms max=536.54ms
    iterations.....................: 600    29.578327/s
    vus............................: 10     min=10       max=10
    vus_max........................: 10     min=10       max=10
exit code: 0
```
```text
$ k6 run -e MODEL=closed -e SERVICE_MS=250 01_closed_vs_open.js
time="2026-11-18T19:15:26Z" level=info msg="model=closed  server capacity=16 req/s  we want 30 req/s" source=console
time="2026-11-18T19:15:46Z" level=info msg="server received=322  longest line=6  most in flight=10" source=console
    checks_total.......: 322     15.69605/s
    checks_succeeded...: 100.00% 322 out of 322
    checks_failed......: 0.00%   0 out of 322
    ✓ status is 200
    http_req_duration..............: avg=390.32ms med=270.26ms p(95)=517.99ms max=750.91ms
    http_req_failed................: 0.00% 0 out of 325
    http_reqs......................: 325   15.842286/s
    iteration_duration.............: avg=627.56ms med=734.58ms p(95)=751.66ms max=984.9ms 
    iterations.....................: 322   15.69605/s
    vus............................: 10    min=10       max=10
    vus_max........................: 10    min=10       max=10
exit code: 0
```
```text
$ k6 run -e MODEL=open -e SERVICE_MS=100 01_closed_vs_open.js
time="2026-11-18T19:15:47Z" level=info msg="model=open  server capacity=40 req/s  we want 30 req/s" source=console
time="2026-11-18T19:16:07Z" level=info msg="server received=601  longest line=1  most in flight=4" source=console
    checks_total.......: 601     29.892536/s
    checks_succeeded...: 100.00% 601 out of 601
    checks_failed......: 0.00%   0 out of 601
    ✓ status is 200
    http_req_duration..............: avg=100.11ms med=100.55ms p(95)=101.47ms max=108.48ms
    http_req_failed................: 0.00%  0 out of 604
    http_reqs......................: 604    30.04175/s
    iteration_duration.............: avg=100.88ms med=100.79ms p(95)=101.88ms max=108.68ms
    iterations.....................: 601    29.892536/s
    vus............................: 3      min=3        max=3  
    vus_max........................: 100    min=100      max=100
exit code: 0
```
```text
$ k6 run -e MODEL=open -e SERVICE_MS=250 01_closed_vs_open.js
time="2026-11-18T19:16:07Z" level=info msg="model=open  server capacity=16 req/s  we want 30 req/s" source=console
time="2026-11-18T19:16:14Z" level=warning msg="Insufficient VUs, reached 100 active VUs and cannot initialize more" executor=constant-arrival-rate scenario=load
time="2026-11-18T19:16:32Z" level=info msg="server received=416  longest line=96  most in flight=100" source=console
    checks_total.......: 396     15.8359/s
    checks_succeeded...: 100.00% 396 out of 396
    checks_failed......: 0.00%   0 out of 396
    ✓ status is 200
    http_req_duration..............: avg=4.62s med=5.98s p(95)=6.24s max=6.25s
    http_req_failed................: 0.00% 0 out of 399
    http_reqs......................: 399   15.955869/s
    dropped_iterations.............: 185   7.398085/s
    iteration_duration.............: avg=4.65s med=5.98s p(95)=6.24s max=6.25s
    iterations.....................: 396   15.8359/s
    vus............................: 20    min=18       max=100
    vus_max........................: 100   min=100      max=100
exit code: 0
```

## 6.2 Coordinated omission (delay server freezes for 6 s)

```text
$ k6 run -e MODEL=closed 02_coordinated_omission.js
time="2026-11-18T19:16:56Z" level=info msg="plan=2400 requests  server received=1780  held by the freeze=10" source=console
    slow_requests_over_1s..........: 10     0.415683/s
    http_req_duration..............: avg=54.23ms  med=20.81ms  p(90)=21.31ms  p(95)=21.58ms  p(99)=22.71ms  max=6s   
    http_req_failed................: 0.00%  0 out of 1783
    http_reqs......................: 1783   74.116302/s
    iteration_duration.............: avg=135.09ms med=101.51ms p(90)=102.33ms p(95)=102.76ms p(99)=104.22ms max=6.08s
    iterations.....................: 1780   73.991597/s
    vus............................: 10     min=10        max=10
    vus_max........................: 10     min=10        max=10
exit code: 0
```
```text
$ k6 run -e MODEL=open 02_coordinated_omission.js
time="2026-11-18T19:17:20Z" level=info msg="plan=2400 requests  server received=2401  held by the freeze=600" source=console
    slow_requests_over_1s..........: 504    20.978646/s
    http_req_duration..............: avg=772.94ms med=20.37ms p(90)=3.62s p(95)=4.81s p(99)=5.78s max=6.02s
    http_req_failed................: 0.00%  0 out of 2404
    http_reqs......................: 2404   100.064814/s
    iteration_duration.............: avg=774.1ms  med=20.66ms p(90)=3.63s p(95)=4.81s p(99)=5.78s max=6.02s
    iterations.....................: 2401   99.939941/s
    vus............................: 2      min=2         max=594
    vus_max........................: 700    min=700       max=700
exit code: 0
```

## 6.3 The six executors

```text
$ k6 run 03_six_executors.js
time="2026-11-18T19:17:20Z" level=info msg="first iteration of shared (shared-iterations)" source=console
time="2026-11-18T19:17:25Z" level=info msg="first iteration of per_vu (per-vu-iterations)" source=console
time="2026-11-18T19:17:30Z" level=info msg="first iteration of constant_vus (constant-vus)" source=console
time="2026-11-18T19:17:36Z" level=info msg="first iteration of ramping_vus (ramping-vus)" source=console
time="2026-11-18T19:17:40Z" level=info msg="first iteration of constant_rate (constant-arrival-rate)" source=console
time="2026-11-18T19:17:46Z" level=info msg="first iteration of ramping_rate (ramping-arrival-rate)" source=console
    http_req_duration..............: avg=860.3µs  min=309.77µs med=776.85µs max=2.88ms   p(90)=1.25ms   p(95)=1.38ms  
    http_req_failed................: 0.00%  0 out of 420
    http_reqs......................: 420    13.99915/s
    iteration_duration.............: avg=101.62ms min=100.6ms  med=101.65ms max=103.25ms p(90)=102.04ms p(95)=102.39ms
    iterations.....................: 420    13.99915/s
      { scenario:constant_rate }...: 51     1.699897/s
      { scenario:constant_vus }....: 200    6.666262/s
      { scenario:per_vu }..........: 20     0.666626/s
      { scenario:ramping_rate }....: 34     1.133265/s
      { scenario:ramping_vus }.....: 95     3.166474/s
      { scenario:shared }..........: 20     0.666626/s
    vus............................: 0      min=0        max=4 
    vus_max........................: 22     min=22       max=22
exit code: 0
```
```text
$ echo 'export const options={scenarios:{x:{executor:"externally-controlled",vus:1,maxVUs:2,duration:"2s"}}};export default function(){}' > /tmp/a3_ext.js; k6 run -q /tmp/a3_ext.js; rm /tmp/a3_ext.js
time="2026-11-18T19:17:50Z" level=error msg="could not initialize '/tmp/a3_ext.js': could not load JS test 'file:///tmp/a3_ext.js': unknown executor type 'externally-controlled'"
```

## 6.4 constant-arrival-rate and ramping-arrival-rate

```text
$ k6 run 04_arrival_rate.js
    dropped_iterations
    ✓ 'count==0' count=0
    iterations{scenario:ramp}
    ✓ 'count>=315' count=324
    iterations{scenario:steady}
    ✓ 'count>=98' count=101
    checks_total.......: 425     16.999043/s
    checks_succeeded...: 100.00% 425 out of 425
    checks_failed......: 0.00%   0 out of 425
    ✓ got a pizza
    http_req_duration..............: avg=67.22ms min=12.01ms med=63.3ms  max=135.02ms p(90)=108.05ms p(95)=113ms   
    http_req_failed................: 0.00%  0 out of 425
    http_reqs......................: 425    16.999043/s
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=67.45ms min=12.18ms med=63.64ms max=135.19ms p(90)=108.42ms p(95)=113.16ms
    iterations.....................: 425    16.999043/s
      { scenario:ramp }............: 324    12.95927/s
      { scenario:steady }..........: 101    4.039773/s
    vus............................: 0      min=0        max=3 
    vus_max........................: 30     min=30       max=30
exit code: 0
```

## 6.5 preAllocatedVUs, maxVUs and dropped iterations

```text
$ k6 run -e PRE=5 -e MAX=5 05_preallocated_dropped.js
time="2026-11-18T19:18:15Z" level=info msg="need about 20 VUs, have preAllocatedVUs=5 maxVUs=5" source=console
time="2026-11-18T19:18:15Z" level=warning msg="Insufficient VUs, reached 5 active VUs and cannot initialize more" executor=constant-arrival-rate scenario=orders
time="2026-11-18T19:18:31Z" level=info msg="server saw at most 5 requests at the same time" source=console
    dropped_iterations
    ✗ 'count==0' count=456
    http_req_duration
    ✓ 'p(95)<800' p(95)=501.31ms
    http_req_duration..............: avg=493.69ms min=363.59µs med=500.47ms max=502.27ms p(90)=501.09ms p(95)=501.31ms
    http_req_failed................: 0.00% 0 out of 147
    http_reqs......................: 147   9.621284/s
    dropped_iterations.............: 456   29.845615/s
    iteration_duration.............: avg=500.6ms  min=499.68ms med=500.58ms max=502.35ms p(90)=501.18ms p(95)=501.48ms
    iterations.....................: 145   9.490382/s
    vus............................: 5     min=4        max=5
    vus_max........................: 5     min=5        max=5
time="2026-11-18T19:18:31Z" level=error msg="thresholds on metrics 'dropped_iterations' have been crossed"
exit code: 99
```
```text
$ k6 run -e PRE=5 -e MAX=30 05_preallocated_dropped.js
time="2026-11-18T19:18:31Z" level=info msg="need about 20 VUs, have preAllocatedVUs=5 maxVUs=30" source=console
time="2026-11-18T19:18:46Z" level=info msg="server saw at most 21 requests at the same time" source=console
    dropped_iterations
    ✗ 'count==0' count=16
    http_req_duration
    ✓ 'p(95)<800' p(95)=501.19ms
    http_req_duration..............: avg=498.75ms min=404.06µs med=500.42ms max=503.01ms p(90)=501ms    p(95)=501.19ms
    http_req_failed................: 0.00%  0 out of 587
    http_reqs......................: 587    37.860582/s
    dropped_iterations.............: 16     1.031975/s
    iteration_duration.............: avg=500.56ms min=499.53ms med=500.52ms max=503.09ms p(90)=501.12ms p(95)=501.3ms 
    iterations.....................: 585    37.731586/s
    vus............................: 20     min=16       max=20
    vus_max........................: 21     min=17       max=21
time="2026-11-18T19:18:46Z" level=error msg="thresholds on metrics 'dropped_iterations' have been crossed"
exit code: 99
```
```text
$ k6 run -e PRE=25 -e MAX=25 05_preallocated_dropped.js
time="2026-11-18T19:18:46Z" level=info msg="need about 20 VUs, have preAllocatedVUs=25 maxVUs=25" source=console
time="2026-11-18T19:19:02Z" level=info msg="server saw at most 21 requests at the same time" source=console
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration
    ✓ 'p(95)<800' p(95)=501.09ms
    http_req_duration..............: avg=498.68ms min=187.03µs med=500.31ms max=502.65ms p(90)=500.91ms p(95)=501.09ms
    http_req_failed................: 0.00%  0 out of 602
    http_reqs......................: 602    38.894696/s
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=500.44ms min=499.57ms med=500.41ms max=502.73ms p(90)=501.03ms p(95)=501.2ms 
    iterations.....................: 600    38.765478/s
    vus............................: 20     min=20       max=20
    vus_max........................: 25     min=25       max=25
exit code: 0
```

## 6.6 Scenario mix 80 / 15 / 5

```text
$ k6 run 06_scenario_mix.js
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{scenario:admin}
    ✓ 'p(95)<800' p(95)=2.89ms
    http_req_duration{scenario:browse}
    ✓ 'p(95)<200' p(95)=97.67ms
    http_req_duration{scenario:buy}
    ✓ 'p(95)<400' p(95)=109.29ms
    checks_total.......: 203     10.094721/s
    checks_succeeded...: 100.00% 203 out of 203
    checks_failed......: 0.00%   0 out of 203
    ✓ admin: logged in
    ✓ browse: got a pizza
    ✓ buy: rating saved
    http_req_duration..............: avg=21.76ms min=400.17µs med=913.28µs max=119.81ms p(90)=81.27ms  p(95)=98.51ms 
      { scenario:admin }...........: avg=1.42ms  min=400.17µs med=1.1ms    max=3.49ms   p(90)=2.86ms   p(95)=2.89ms  
      { scenario:browse }..........: avg=20.59ms min=413.85µs med=824.76µs max=112.24ms p(90)=76.79ms  p(95)=97.67ms 
      { scenario:buy }.............: avg=38.12ms min=1.57ms   med=13.99ms  max=119.81ms p(90)=96.63ms  p(95)=109.29ms
    http_req_failed................: 0.00%  0 out of 567
    http_reqs......................: 567    28.195601/s
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=61.09ms min=2.3ms    med=62.12ms  max=122.49ms p(90)=108.11ms p(95)=110.94ms
    iterations.....................: 203    10.094721/s
      { scenario:admin }...........: 11     0.547005/s
      { scenario:browse }..........: 161    8.006158/s
      { scenario:buy }.............: 31     1.541558/s
    vus............................: 0      min=0        max=0 
    vus_max........................: 12     min=12       max=12
exit code: 0
```

## 6.7 From an access log to a load profile

```text
$ python3 support/make_access_log.py
wrote 37177 lines to /home/ubuntu/k6c/a3/sections/06-workload-modelling/data/access.log
```
```text
$ python3 final/07_log_to_profile.py data/access.log --scale 100
user requests in log       29612   (scale x100)
average rate                  34.27 req/s
peak hour                  20:00      90.67 req/s
busiest minute in peak       141.67 req/s
peak / average                 2.65 x
sessions per second (peak)    18.47
requests per session           4.94
scenario mix               {'browse': 0.792, 'buy': 0.159, 'admin': 0.048}
think time, seconds        {'p10': 3.0, 'p25': 4.0, 'p50': 7.0, 'p75': 12.0, 'p90': 20.0, 'p99': 30.0}
endpoint mix at peak:
   23.9 %  POST /api/pizza
   19.4 %  GET /
   16.1 %  GET /api/quotes
   16.0 %  GET /api/doughs
   10.8 %  GET /api/pizza/{id}
    4.3 %  GET /api/ratings
    3.2 %  POST /api/ratings
    3.2 %  POST /api/users/token/login
    1.0 %  GET /api/ratings/{id}
    1.0 %  DELETE /api/ratings/{id}
    1.0 %  POST /api/admin/login
wrote /home/ubuntu/k6c/a3/sections/06-workload-modelling/data/profile.json
```
```text
$ k6 run 07_run_profile.js
time="2026-11-18T19:19:23Z" level=info msg="peak hour 20:00  sessions at peak: browse=878/min  buy=176/min  admin=53/min" source=console
    dropped_iterations
    ✓ 'count==0' count=0
    checks_total.......: 158     6.565526/s
    checks_succeeded...: 100.00% 158 out of 158
    checks_failed......: 0.00%   0 out of 158
    ✓ browse: got a pizza
    ✓ buy: rating saved
    http_req_duration..............: avg=20.17ms min=418.17µs med=758.5µs max=113.72ms p(90)=74.16ms  p(95)=89.63ms 
    http_req_failed................: 0.00%  0 out of 462
    http_reqs......................: 462    19.19793/s
    dropped_iterations.............: 0      0/s
    iteration_duration.............: avg=56.85ms min=2.05ms   med=54.42ms max=115.57ms p(90)=101.71ms p(95)=108.23ms
    iterations.....................: 165    6.856403/s
      { scenario:admin }...........: 7      0.290878/s
      { scenario:browse }..........: 132    5.485123/s
      { scenario:buy }.............: 26     1.080403/s
    vus............................: 1      min=0        max=2 
    vus_max........................: 60     min=60       max=60
exit code: 0
```

## 6.8 Little's law

```text
$ k6 run 08_littles_law.js
Little's law check
  measured throughput X   = 9.98 iterations/s
  measured response   R   = 0.201 s
  think time          Z   = 0.800 s
  N = X x (R + Z)         = 9.99 users
  VUs we really ran       = 10
  difference              = -0.1 %
  VUs needed for 50 it/s  = 51
exit code: 0
```
```text
$ k6 run -e VUS=20 -e THINK=1.8 08_littles_law.js
Little's law check
  measured throughput X   = 9.99 iterations/s
  measured response   R   = 0.201 s
  think time          Z   = 1.800 s
  N = X x (R + Z)         = 19.99 users
  VUs we really ran       = 20
  difference              = -0.0 %
  VUs needed for 50 it/s  = 101
exit code: 0
```

## 6.9 Pacing and think time

```text
$ k6 run 09_pacing_think_time.js
    cycle_time_ms
    ✓ 'med>1950' med=2s
    ✓ 'p(95)<2500' p(95)=2.09s
    cycle_time_ms..................: avg=2.01s    min=2s       med=2s       max=2.46s    p(90)=2s      p(95)=2.09s   
    think_time_ms..................: avg=494.02ms min=1.66ms   med=366.93ms max=1.5s     p(90)=1.08s   p(95)=1.3s    
    http_req_duration..............: avg=26.28ms  min=375.89µs med=3.5ms    max=125.85ms p(90)=91.19ms p(95)=106.83ms
    http_req_failed................: 0.00%  0 out of 450
    http_reqs......................: 450    14.622003/s
    iteration_duration.............: avg=2.01s    min=1.99s    med=2s       max=2.46s    p(90)=2s      p(95)=2.09s   
    iterations.....................: 150    4.874001/s
    vus............................: 10     min=10       max=10
    vus_max........................: 10     min=10       max=10
exit code: 0
```

## Worksheet solution (SlowShop on 8081, a tenth of the load, think time 10 times faster)

```text
$ k6 run -e LOAD=0.1 -e SPEED=10 -e PEAK=20s -e RAMP=5s slowshop_workload.js
    dropped_iterations
    ✓ 'count==0' count=0
    http_req_duration{scenario:buy}
    ✓ 'p(95)<500' p(95)=6.9ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
    checks_total.......: 8       0.272577/s
    checks_succeeded...: 100.00% 8 out of 8
    checks_failed......: 0.00%   0 out of 8
    ✓ logged in
    ✓ order created
    http_req_duration..............: avg=5.16ms min=965.89µs med=3.05ms max=18.81ms p(90)=13.84ms p(95)=15.24ms
      { scenario:buy }.............: avg=3.62ms min=965.89µs med=3.42ms max=8.08ms  p(90)=5.72ms  p(95)=6.9ms  
    http_req_failed................: 0.00% 0 out of 98
    http_reqs......................: 98    3.339067/s
    dropped_iterations.............: 0     0/s
    iteration_duration.............: avg=2.11s  min=1.52s    med=2.02s  max=2.82s   p(90)=2.72s   p(95)=2.8s   
    iterations.....................: 23    0.783659/s
      { scenario:browse }..........: 17    0.579226/s
      { scenario:buy }.............: 2     0.068144/s
      { scenario:report }..........: 0     0/s
      { scenario:search }..........: 4     0.136288/s
    vus............................: 1     min=0       max=4
    vus_max........................: 8     min=8       max=8
exit code: 0
```
