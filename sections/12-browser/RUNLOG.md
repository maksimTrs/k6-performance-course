# Section 12 run log

Build box: Ubuntu 24.04, 16 vCPU, k6 v2.4.0 (commit dd9395906d, go1.26.11), Google Chrome 157.0.8103.78,
Playwright 1.65.1 (in `~/pwnode`), k6 Studio 2.1.3. Date: 18 Nov 2026 (UTC).
Targets: QuickPizza `localhost:3333` (shared instance), SlowShop `localhost:8081` (assignment).
All runs from `~/k6c/a6/s12/final` with `K6_BROWSER_HEADLESS=true` unless the block says otherwise.
Output is the real tail of each run; blank lines and the `data_*` / `vus*` lines are cut to keep it short.
The box is shared by ten agents, so absolute numbers move between runs.

## Scripted pass

### 12.1 Protocol-level vs browser-level

```
$ k6 run -q 01_protocol_vs_browser.js
    HTTP
    http_req_duration..............: avg=328.19µs min=216.74µs med=237.86µs max=482.36µs p(90)=476.1µs  p(95)=479.23µs
      { expected_response:true }...: avg=328.19µs min=216.74µs med=237.86µs max=482.36µs p(90)=476.1µs  p(95)=479.23µs
    http_req_failed................: 0.00%  0 out of 5
    http_reqs......................: 5      0.585953/s
    EXECUTION
    iteration_duration.............: avg=468.69ms min=286.05µs med=462.85ms max=948.15ms p(90)=943.09ms p(95)=945.62ms
    iterations.....................: 10     1.171907/s
    NETWORK
    BROWSER
    browser_http_req_duration......: avg=11.23ms  min=803µs    med=11.08ms  max=34.33ms  p(90)=21.11ms  p(95)=26.78ms 
    browser_http_req_failed........: 0.00%  0 out of 100
    WEB_VITALS
    browser_web_vital_cls..........: avg=0        min=0        med=0        max=0        p(90)=0        p(95)=0       
    browser_web_vital_fcp..........: avg=100ms    min=92ms     med=96ms     max=112ms    p(90)=110.4ms  p(95)=111.2ms 
    browser_web_vital_inp..........: avg=0s       min=0s       med=0s       max=0s       p(90)=0s       p(95)=0s      
    browser_web_vital_lcp..........: avg=100ms    min=92ms     med=96ms     max=112ms    p(90)=110.4ms  p(95)=111.2ms 
    browser_web_vital_ttfb.........: avg=1.97ms   min=1.79ms   med=2ms      max=2.19ms   p(90)=2.11ms   p(95)=2.15ms  
exit code: 0
```

### 12.2 First browser test (headless)

```
$ k6 run -q 02_first_browser_test.js
    ✓ home page is 200
    ✓ heading is shown
    ✓ a pizza was recommended
    EXECUTION
    iteration_duration..........: avg=525.11ms min=525.11ms med=525.11ms max=525.11ms p(90)=525.11ms p(95)=525.11ms
    iterations..................: 1      1.425641/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=12.46ms  min=826.99µs med=9.91ms   max=72.95ms  p(90)=15.85ms  p(95)=26.97ms 
    browser_http_req_failed.....: 0.00%  0 out of 21
    WEB_VITALS
    browser_web_vital_cls.......: avg=0        min=0        med=0        max=0        p(90)=0        p(95)=0       
    browser_web_vital_fcp.......: avg=100ms    min=100ms    med=100ms    max=100ms    p(90)=100ms    p(95)=100ms   
    browser_web_vital_inp.......: avg=16ms     min=16ms     med=16ms     max=16ms     p(90)=16ms     p(95)=16ms    
    browser_web_vital_lcp.......: avg=100ms    min=100ms    med=100ms    max=100ms    p(90)=100ms    p(95)=100ms   
    browser_web_vital_ttfb......: avg=1.8ms    min=1.8ms    med=1.8ms    max=1.8ms    p(90)=1.8ms    p(95)=1.8ms   
exit code: 0
```

### 12.2 First browser test (headed, Xvfb :7)

```
$ DISPLAY=:7 K6_BROWSER_HEADLESS=false k6 run -q 02_first_browser_test.js
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=14.59ms  min=953µs    med=14.6ms   max=75.53ms  p(90)=18.61ms  p(95)=31.17ms 
    browser_http_req_failed.....: 0.00%  0 out of 21
    WEB_VITALS
    browser_web_vital_cls.......: avg=0        min=0        med=0        max=0        p(90)=0        p(95)=0       
    browser_web_vital_fcp.......: avg=112ms    min=112ms    med=112ms    max=112ms    p(90)=112ms    p(95)=112ms   
    browser_web_vital_inp.......: avg=24ms     min=24ms     med=24ms     max=24ms     p(90)=24ms     p(95)=24ms    
    browser_web_vital_lcp.......: avg=112ms    min=112ms    med=112ms    max=112ms    p(90)=112ms    p(95)=112ms   
    browser_web_vital_ttfb......: avg=2.1ms    min=2.1ms    med=2.1ms    max=2.1ms    p(90)=2.1ms    p(95)=2.1ms   
exit code: 0
```

### 12.2 Headed with no display (the error a student will hit on a server)

```
$ env -u DISPLAY K6_BROWSER_HEADLESS=false k6 run -q 02_first_browser_test.js
    iterations...........: 1   15.889651/s
    NETWORK
time="2026-11-18T19:26:36Z" level=error msg="error building browser on IterStart: launching browser: Missing X server or $DISPLAY at default (file:///home/ubuntu/k6c/a6/s
exit code: 108
```

### 12.3 Locators, waits, async

```
$ k6 run -q 03_locators_waits_async.js
    ✓ rating was saved
    EXECUTION
    iteration_duration..........: avg=2.79s   min=2.79s    med=2.79s  max=2.79s   p(90)=2.79s   p(95)=2.79s  
    iterations..................: 1      0.337219/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=13.75ms min=901.99µs med=8.41ms max=60.29ms p(90)=32.86ms p(95)=33.06ms
    browser_http_req_failed.....: 0.00%  0 out of 43
    WEB_VITALS
    browser_web_vital_cls.......: avg=0       min=0        med=0      max=0       p(90)=0       p(95)=0      
    browser_web_vital_fcp.......: avg=60ms    min=52ms     med=60ms   max=68ms    p(90)=66.4ms  p(95)=67.2ms 
    browser_web_vital_inp.......: avg=16ms    min=16ms     med=16ms   max=16ms    p(90)=16ms    p(95)=16ms   
    browser_web_vital_lcp.......: avg=60ms    min=52ms     med=60ms   max=68ms    p(90)=66.4ms  p(95)=67.2ms 
    browser_web_vital_ttfb......: avg=3.19ms  min=2.5ms    med=3.19ms max=3.89ms  p(90)=3.75ms  p(95)=3.82ms 
exit code: 0
```

### 12.4 Browser options and scenarios

```
$ k6 run -q 04_browser_options_scenarios.js
    checks_failed......: 0.00%   0 out of 23
    ✓ phone viewport is 375 wide
    ✓ desktop viewport is 1920 wide
    EXECUTION
    iteration_duration..........: avg=1.35s    min=1.24s    med=1.34s   max=1.5s     p(90)=1.43s    p(95)=1.46s   
    iterations..................: 23     1.491946/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=17.3ms   min=733.99µs med=15.27ms max=127.57ms p(90)=33.01ms  p(95)=42.9ms  
    browser_http_req_failed.....: 0.00%  0 out of 483
    WEB_VITALS
    browser_web_vital_cls.......: avg=0.000335 min=0        med=0       max=0.001284 p(90)=0.001284 p(95)=0.001284
    browser_web_vital_fcp.......: avg=114.78ms min=96ms     med=108ms   max=144ms    p(90)=135.19ms p(95)=136ms   
    browser_web_vital_inp.......: avg=18.08ms  min=16ms     med=16ms    max=24ms     p(90)=24ms     p(95)=24ms    
    browser_web_vital_lcp.......: avg=114.78ms min=96ms     med=108ms   max=144ms    p(90)=135.19ms p(95)=136ms   
    browser_web_vital_ttfb......: avg=2.51ms   min=1.39ms   med=2.19ms  max=5.09ms   p(90)=3.52ms   p(95)=3.69ms  
exit code: 0
```

### 12.5 Checks, screenshots (happy path)

```
$ k6 run -q 05_checks_screenshots_failures.js
    journey_failed
    ✓ 'count==0' count=0
  █ TOTAL RESULTS 
    checks_total.......: 2       0.643968/s
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    ✓ title is QuickPizza
    CUSTOM
    journey_failed..............: 0      0/s
    EXECUTION
    iteration_duration..........: avg=1.37s   min=1.32s med=1.37s   max=1.42s   p(90)=1.41s   p(95)=1.41s  
    iterations..................: 2      0.643968/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=12.88ms min=888µs med=11.29ms max=70.66ms p(90)=20.22ms p(95)=27.56ms
    browser_http_req_failed.....: 0.00%  0 out of 42
    WEB_VITALS
    browser_web_vital_cls.......: avg=0       min=0     med=0       max=0       p(90)=0       p(95)=0      
    browser_web_vital_fcp.......: avg=90ms    min=84ms  med=90ms    max=96ms    p(90)=94.8ms  p(95)=95.4ms 
    browser_web_vital_inp.......: avg=16ms    min=16ms  med=16ms    max=16ms    p(90)=16ms    p(95)=16ms   
    browser_web_vital_lcp.......: avg=90ms    min=84ms  med=90ms    max=96ms    p(90)=94.8ms  p(95)=95.4ms 
    browser_web_vital_ttfb......: avg=1.85ms  min=1.7ms med=1.85ms  max=2ms     p(90)=1.97ms  p(95)=1.98ms 
exit code: 0
```

### 12.5 Checks, screenshots (-e BREAK=1)

```
$ k6 run -q -e BREAK=1 05_checks_screenshots_failures.js ; ls -1 screenshots
time="2026-11-18T19:31:30Z" level=warning msg="page console error: Faro\\n either \\\"url\\\" or \\\"transports\\\" must be defined" source=console
time="2026-11-18T19:31:34Z" level=error msg="journey failed: clicking on \"internal:role=button[name='Burger, Please!'i]\": timed out after 3s (screenshot: screenshots/05_FAILED_vu1_iter0.png)" source
time="2026-11-18T19:31:34Z" level=warning msg="page console error: Faro\\n either \\\"url\\\" or \\\"transports\\\" must be defined" source=console
time="2026-11-18T19:31:38Z" level=error msg="journey failed: clicking on \"internal:role=button[name='Burger, Please!'i]\": timed out after 3s (screenshot: screenshots/05_FAILED_vu1_iter1.png)" source
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    journey_failed
    ✗ 'count==0' count=2
  █ TOTAL RESULTS 
    checks_total.......: 2       0.234247/s
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    ✓ title is QuickPizza
    CUSTOM
    journey_failed..............: 2      0.234247/s
    EXECUTION
    NETWORK
    BROWSER
    WEB_VITALS
time="2026-11-18T19:31:38Z" level=error msg="thresholds on metrics 'journey_failed' have been crossed"
exit code: 99
05_FAILED_vu1_iter0.png
05_FAILED_vu1_iter1.png
05_recommendation.png
```

### 12.6 Web Vitals

```
$ k6 run -q 06_web_vitals.js
    browser_web_vital_lcp
    ✓ 'p(75)<2500' p(75)=99ms
  █ TOTAL RESULTS 
    CUSTOM
    time_to_pizza...............: avg=326.5ms  min=284ms    med=312ms   p(75)=360.5ms p(95)=373.4ms  max=377ms   
    EXECUTION
    iteration_duration..........: avg=1.48s    min=1.44s    med=1.47s   p(75)=1.52s   p(95)=1.53s    max=1.53s   
    iterations..................: 10     1.213434/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=12.51ms  min=712.99µs med=10.74ms p(75)=16.3ms  p(95)=29.32ms  max=107.52ms
    browser_http_req_failed.....: 4.54%  10 out of 220
    WEB_VITALS
    browser_web_vital_cls.......: avg=0.000867 min=0        med=0       p(75)=0       p(95)=0.004335 max=0.004335
    browser_web_vital_fcp.......: avg=96.8ms   min=88ms     med=96ms    p(75)=99ms    p(95)=110.6ms  max=116ms   
    browser_web_vital_inp.......: avg=16ms     min=16ms     med=16ms    p(75)=16ms    p(95)=16ms     max=16ms    
    browser_web_vital_lcp.......: avg=96.8ms   min=88ms     med=96ms    p(75)=99ms    p(95)=110.6ms  max=116ms   
    browser_web_vital_ttfb......: avg=1.96ms   min=1.39ms   med=1.75ms  p(75)=2.25ms  p(95)=2.83ms   max=3.1ms   
exit code: 0
```

### 12.7 Thresholds per page

```
$ k6 run -q 07_thresholds_per_page.js
    browser_web_vital_lcp{page:admin}
    ✓ 'p(75)<2500' p(75)=38ms
    browser_web_vital_lcp{page:home}
    ✓ 'p(75)<1500' p(75)=166ms
    browser_web_vital_lcp{page:login}
    ✓ 'p(75)<2000' p(75)=52ms
    browser_web_vital_ttfb{page:home}
    ✓ 'p(95)<300' p(95)=13.47ms
  █ TOTAL RESULTS 
    checks_total.......: 18      2.000706/s
    checks_succeeded...: 100.00% 18 out of 18
    checks_failed......: 0.00%   0 out of 18
    ✓ home heading
    ✓ login heading
    ✓ admin heading
    EXECUTION
    iteration_duration.................: avg=2.79s    min=2.69s  med=2.83s   max=2.85s    p(90)=2.85s   p(95)=2.85s   
    iterations.........................: 6      0.666902/s
    NETWORK
    BROWSER
    browser_http_req_duration..........: avg=15.7ms   min=695µs  med=13.75ms max=81.57ms  p(90)=41.38ms p(95)=46.23ms 
    browser_http_req_failed............: 0.00%  0 out of 324
    WEB_VITALS
    browser_web_vital_cls..............: avg=0.003261 min=0      med=0       max=0.025914 p(90)=0.01018 p(95)=0.025914
      { page:home }....................: avg=0        min=0      med=0       max=0        p(90)=0       p(95)=0       
    browser_web_vital_fcp..............: avg=70.88ms  min=24ms   med=48ms    max=176ms    p(90)=155.2ms p(95)=172.6ms 
      { url:http://localhost:3333/ }...: avg=136ms    min=88ms   med=142ms   max=176ms    p(90)=174ms   p(95)=175ms   
    browser_web_vital_inp..............: avg=0s       min=0s     med=0s      max=0s       p(90)=0s      p(95)=0s      
    browser_web_vital_lcp..............: avg=70.88ms  min=24ms   med=48ms    max=176ms    p(90)=155.2ms p(95)=172.6ms 
      { page:admin }...................: avg=32ms     min=24ms   med=30ms    max=40ms     p(90)=40ms    p(95)=40ms    
      { page:home }....................: avg=136ms    min=88ms   med=142ms   max=176ms    p(90)=174ms   p(95)=175ms   
      { page:login }...................: avg=44.66ms  min=28ms   med=48ms    max=60ms     p(90)=56ms    p(95)=58ms    
    browser_web_vital_ttfb.............: avg=3.82ms   min=1.59ms med=2.5ms   max=13.9ms   p(90)=6.74ms  p(95)=12.45ms 
      { page:home }....................: avg=5.95ms   min=1.69ms med=2.94ms  max=13.9ms   p(90)=13.05ms p(95)=13.47ms 
exit code: 0
```

### 12.8 Hybrid (default: 20 API VUs + 2 browsers)

```
$ k6 run -q 08_hybrid_api_plus_browser.js
    http_req_duration{scenario:api_load}
    ✓ 'p(95)<500' p(95)=142.99ms
    http_req_failed{scenario:api_load}
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 669     16.424386/s
    checks_succeeded...: 100.00% 669 out of 669
    checks_failed......: 0.00%   0 out of 669
    ✓ api: pizza is 200
    ✓ ui: pizza is shown
    HTTP
    http_req_duration..............: avg=88.01ms  min=21.19ms med=88.71ms max=194.43ms p(90)=130.28ms p(95)=142.99ms
      { expected_response:true }...: avg=88.01ms  min=21.19ms med=88.71ms max=194.43ms p(90)=130.28ms p(95)=142.99ms
      { scenario:api_load }........: avg=88.01ms  min=21.19ms med=88.71ms max=194.43ms p(90)=130.28ms p(95)=142.99ms
    http_req_failed................: 0.00%  0 out of 653
      { scenario:api_load }........: 0.00%  0 out of 653
    http_reqs......................: 653    16.031576/s
    EXECUTION
    iteration_duration.............: avg=1.14s    min=1.02s   med=1.09s   max=3.59s    p(90)=1.13s    p(95)=1.15s   
    iterations.....................: 669    16.424386/s
    NETWORK
    BROWSER
    browser_http_req_duration......: avg=37.16ms  min=1.36ms  med=32.82ms max=186.91ms p(90)=80.85ms  p(95)=106.44ms
    browser_http_req_failed........: 0.00%  0 out of 338
    WEB_VITALS
    browser_web_vital_cls..........: avg=0.000813 min=0       med=0       max=0.004335 p(90)=0.004335 p(95)=0.004335
    browser_web_vital_fcp..........: avg=213.75ms min=160ms   med=204ms   max=344ms    p(90)=256ms    p(95)=287ms   
    browser_web_vital_inp..........: avg=22.5ms   min=16ms    med=24ms    max=24ms     p(90)=24ms     p(95)=24ms    
    browser_web_vital_lcp..........: avg=213.75ms min=160ms   med=204ms   max=344ms    p(90)=256ms    p(95)=287ms   
    browser_web_vital_ttfb.........: avg=6.33ms   min=2.3ms   med=4.84ms  max=20.6ms   p(90)=10ms     p(95)=13.32ms 
exit code: 0
```

### 12.9 Playwright original

```
$ cd 09_playwright && ln -sfn ~/pwnode/node_modules node_modules && npx playwright test; cd ..
Running 1 test using 1 worker
  ✓  1 [chromium] › pizza.spec.ts:11:1 › logged-in user orders and rates a pizza (1.4s)
  1 passed (2.2s)
exit code: 0
```

### 12.9 Converted to k6

```
$ k6 run -q 09_playwright_to_k6.js
    browser_web_vital_lcp
    ✓ 'p(75)<2500' p(75)=137ms
  █ TOTAL RESULTS 
    EXECUTION
    iteration_duration..........: avg=2.38s    min=2.16s    med=2.38s   max=2.57s    p(90)=2.48s    p(95)=2.52s   
    iterations..................: 12     0.727572/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=23.87ms  min=756.99µs med=12.24ms max=139.83ms p(90)=61.43ms  p(95)=80.34ms 
    browser_http_req_failed.....: 0.00%  0 out of 516
    WEB_VITALS
    browser_web_vital_cls.......: avg=0.007201 min=0        med=0       max=0.025914 p(90)=0.025914 p(95)=0.025914
    browser_web_vital_fcp.......: avg=105ms    min=60ms     med=94ms    max=188ms    p(90)=149.6ms  p(95)=158.79ms
    browser_web_vital_inp.......: avg=18.66ms  min=16ms     med=16ms    max=24ms     p(90)=24ms     p(95)=24ms    
    browser_web_vital_lcp.......: avg=105ms    min=60ms     med=94ms    max=188ms    p(90)=149.6ms  p(95)=158.79ms
    browser_web_vital_ttfb......: avg=7.32ms   min=1.89ms   med=6.2ms   max=20.1ms   p(90)=13.43ms  p(95)=19.03ms 
exit code: 0
```

### 12.10 Studio: exported browser script with plain k6

```
$ k6 run -q 10_studio/studio_browser_recorded.js
    iteration_duration..........: avg=1.27s    min=1.27s    med=1.27s  max=1.27s    p(90)=1.27s    p(95)=1.27s   
    iterations..................: 1      0.690843/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=10.92ms  min=701.99µs med=9.07ms max=41.71ms  p(90)=22.17ms  p(95)=34.4ms  
    browser_http_req_failed.....: 0.00%  0 out of 61
    WEB_VITALS
    browser_web_vital_cls.......: avg=0.008638 min=0        med=0      max=0.025914 p(90)=0.020731 p(95)=0.023323
    browser_web_vital_fcp.......: avg=89.33ms  min=52ms     med=72ms   max=144ms    p(90)=129.6ms  p(95)=136.8ms 
    browser_web_vital_inp.......: avg=16ms     min=16ms     med=16ms   max=16ms     p(90)=16ms     p(95)=16ms    
    browser_web_vital_lcp.......: avg=89.33ms  min=52ms     med=72ms   max=144ms    p(90)=129.6ms  p(95)=136.8ms 
    browser_web_vital_ttfb......: avg=2.63ms   min=1.5ms    med=2.19ms max=4.2ms    p(90)=3.8ms    p(95)=4ms     
exit code: 0
```

### 12.11 Studio: exported HTTP script with plain k6

```
$ k6 run -q 10_studio/studio_http_generated.js
  █ TOTAL RESULTS 
    checks_total.......: 928     30.10249/s
    checks_succeeded...: 100.00% 928 out of 928
    checks_failed......: 0.00%   0 out of 928
    ✓ status equals 200
    ✓ status equals 201
    HTTP
    http_req_duration..............: avg=5.03ms min=136.52µs med=367.98µs max=115.65ms p(90)=5.17ms p(95)=39.98ms
      { expected_response:true }...: avg=5.03ms min=136.52µs med=367.98µs max=115.65ms p(90)=5.17ms p(95)=39.98ms
    http_req_failed................: 0.00%  0 out of 928
    http_reqs......................: 928    30.10249/s
    EXECUTION
    iteration_duration.............: avg=2.06s  min=1.08s    med=2.01s    max=3.06s    p(90)=2.88s  p(95)=2.95s  
    iterations.....................: 58     1.881406/s
    NETWORK
exit code: 0
```

### Assignment: SlowShop checkout page budget

```
$ k6 run -q solution.js
    browser_web_vital_lcp{page:cart}
    ✓ 'p(75)<1000' p(75)=20ms
    browser_web_vital_lcp{page:checkout}
    ✓ 'p(75)<1000' p(75)=16ms
    browser_web_vital_lcp{page:login}
    ✓ 'p(75)<1000' p(75)=44ms
    browser_web_vital_lcp{page:product}
    ✓ 'p(75)<1500' p(75)=43ms
    browser_web_vital_lcp{page:products}
    ✓ 'p(75)<1500' p(75)=37ms
    browser_web_vital_ttfb{page:products}
    ✓ 'p(95)<300' p(95)=6.07ms
    checks
    ✓ 'rate==1' rate=100.00%
    journey_failed
    ✓ 'count==0' count=0
    place_order_time
    ✓ 'p(95)<1500' p(95)=288.6ms
  █ TOTAL RESULTS 
    checks_total.......: 24      0.626064/s
    checks_succeeded...: 100.00% 24 out of 24
    checks_failed......: 0.00%   0 out of 24
    ✓ cart has an item
    ✓ order has a number
    CUSTOM
    journey_failed..............: 0      0/s
    place_order_time............: avg=283.16ms min=277ms   med=282ms    max=293ms    p(90)=285ms    p(95)=288.6ms 
    EXECUTION
    iteration_duration..........: avg=9.39s    min=9.37s   med=9.39s    max=9.43s    p(90)=9.42s    p(95)=9.42s   
    iterations..................: 12     0.313032/s
    NETWORK
    BROWSER
    browser_http_req_duration...: avg=5.19ms   min=12.99µs med=2.44ms   max=58.44ms  p(90)=14.83ms  p(95)=15.52ms 
    browser_http_req_failed.....: 4.16%  12 out of 288
    WEB_VITALS
    browser_web_vital_cls.......: avg=0.034537 min=0       med=0.024647 max=0.176512 p(90)=0.079178 p(95)=0.114113
    browser_web_vital_fcp.......: avg=27.8ms   min=16ms    med=24ms     max=64ms     p(90)=44ms     p(95)=44ms    
    browser_web_vital_inp.......: avg=16ms     min=16ms    med=16ms     max=16ms     p(90)=16ms     p(95)=16ms    
    browser_web_vital_lcp.......: avg=31.46ms  min=16ms    med=36ms     max=64ms     p(90)=44ms     p(95)=52ms    
      { page:cart }.............: avg=20ms     min=20ms    med=20ms     max=20ms     p(90)=20ms     p(95)=20ms    
      { page:checkout }.........: avg=17.33ms  min=16ms    med=16ms     max=24ms     p(90)=23.2ms   p(95)=24ms    
      { page:login }............: avg=43ms     min=32ms    med=42ms     max=64ms     p(90)=54.8ms   p(95)=59.59ms 
      { page:product }..........: avg=40.33ms  min=36ms    med=36ms     max=52ms     p(90)=52ms     p(95)=52ms    
      { page:products }.........: avg=36.66ms  min=24ms    med=36ms     max=44ms     p(90)=43.6ms   p(95)=44ms    
    browser_web_vital_ttfb......: avg=3.63ms   min=1.6ms   med=3.69ms   max=10.6ms   p(90)=5.52ms   p(95)=5.89ms  
      { page:products }.........: avg=5.32ms   min=4.69ms  med=5.1ms    max=6.29ms   p(90)=5.89ms   p(95)=6.07ms  
exit code: 0
```


## Runs done once, by hand (not part of the scripted pass above)

### 12.8 Hybrid as in the lesson title: 500 API VUs + 5 browsers (run once)

```
$ K6_BROWSER_HEADLESS=true k6 run -q -e API_VUS=500 -e BROWSERS=5 08_hybrid_api_plus_browser.js
time="2026-11-18T18:59:30Z" level=error msg="Uncaught (in promise) waiting for \"#recommendations\": timed out after 30000ms" executor=constant-vus ...
  █ THRESHOLDS
    browser_web_vital_inp
    ✓ 'p(75)<200' p(75)=24ms
    browser_web_vital_lcp
    ✓ 'p(75)<2500' p(75)=410ms
    checks
    ✗ 'rate>0.99' rate=20.26%
    http_req_duration{scenario:api_load}
    ✗ 'p(95)<500' p(95)=3.53s
    http_req_failed{scenario:api_load}
    ✗ 'rate<0.01' rate=79.76%
    ✗ api: pizza is 200
      ↳  20% — ✓ 1148 / ✗ 4525
    ✓ ui: pizza is shown
    http_req_duration..............: avg=2.22s    min=29.63ms  med=2.2s     max=5.18s    p(90)=3.25s    p(95)=3.53s
    http_req_failed................: 79.76% 4525 out of 5673
    http_reqs......................: 5673   132.41011/s
    vus_max........................: 505    min=505          max=505
    browser_web_vital_lcp..........: avg=366.28ms min=220ms    med=364ms    max=512ms    p(90)=461.6ms  p(95)=486.79ms
time="2026-11-18T18:59:30Z" level=error msg="thresholds on metrics 'checks, http_req_duration{scenario:api_load}, http_req_failed{scenario:api_load}' have been crossed"
exit code: 99
```
QuickPizza's own log for that minute: 4692 responses with status 500 on `/api/pizza`
(`"Failed to save recommendation","err":"context canceled"`). So on this box the local QuickPizza image cannot serve
500 concurrent pizza users. A third run with `-e API_VUS=100 -e BROWSERS=3 -e DURATION=15s` gave 4.86 % failed and
p95 = 1.12 s (other agents were loading the same instance). LCP stayed "good" in all three runs.

### 12.10 / 12.11 k6 Studio 2.1.3 on Xvfb :7 (driven with xdotool, screenshots in `final/10_studio/screens/`)

```
$ curl -sLo k6-studio.deb https://github.com/grafana/k6-studio/releases/download/v2.1.3/k6-studio_2.1.3_amd64.deb   # 231 MB
$ sudo apt-get install -y ./k6-studio.deb xdotool scrot imagemagick
$ Xvfb :7 -screen 0 1920x1080x24 &
$ DISPLAY=:7 k6-studio
launching proxy {"mode":"regular","port":6000,"automaticallyFindPort":true,"sslInsecure":false}
Proxy Started~
browser:start event received
browser started
```
What happened, in order:
1. Window "Grafana k6 Studio" (v2.1.3) appeared, no login asked.
2. Record flow, URL `http://localhost:3333`: Chrome opened through the proxy, the journey was clicked.
   Result: Browser events 9, Requests 4, and all 4 were Chrome's own calls to google.com. No QuickPizza request
   was captured (`screens/03_localhost_no_requests.png`).
3. Create test > Browser test: 8 actions listed, Script tab shows a k6 browser script, Validate ran it (green),
   export wrote `~/k6-studio/Scripts/studio_browser_recorded.js`.
4. New recording, URL `http://10.0.0.10:3333` (private IP): Requests 23 (static assets 51 hidden),
   Browser events 9. HAR 3.0 MB.
5. Create test > HTTP test > "Start guided setup": panel "Sign in to continue. Guided setup uses the Grafana
   Assistant, which needs a Grafana Cloud account." (`screens/09_guided_setup_needs_login.png`).
6. "Open generator" (manual): allowed hosts dialog, then 18 requests. "Autocorrelate" button: dialog
   "Sign in to Grafana Cloud to use the Grafana Assistant." (`screens/10_autocorrelate_needs_login.png`).
7. "Add rule manually" offers Correlation, Parameterization, Custom code, Verification.
8. Rules written into the `.k6g` file, Studio reloaded it and listed them; Validate: 16 requests, all 200/201;
   export wrote the HTTP script.

Proxy bypass check, without Studio:
```
$ google-chrome --headless=new --proxy-server=http://127.0.0.1:6999 --dump-dom http://localhost:3333/api/quotes | head -c 60
<html><head><meta name="color-scheme" content="light dark">        <- answered: localhost ignores the (dead) proxy
$ google-chrome --headless=new --proxy-server=http://127.0.0.1:6999 --dump-dom http://quickpizza.test:3333/api/quotes | head -c 60
                                                                    <- empty: the alias goes to the proxy
$ google-chrome --headless=new --proxy-server=http://127.0.0.1:6000 --dump-dom http://quickpizza.test:3333/api/quotes | head -c 60
<html><head><meta name="color-scheme" content="light dark">        <- answered through Studio's proxy on 6000
```
CSRF check with curl (why the correlation rule is needed): stale token in the login body = 401, fresh = 200.

### Probes that changed what the comments say
- A threshold on `browser_web_vital_lcp{page:hmoe}` (typo, no samples): `✓ 'p(75)<1500' p(75)=0s`, exit 0.
- `expect()` failing: `level=error msg="test aborted: ... expect(received).toContainText(expected)"`, exit code 108,
  1 of 2 iterations ran. `expect.soft()` failing: caught by try/catch, both iterations ran, exit 0.
- `page.on('pageerror')`: `GoError: unknown page on event: "pageerror"`. Supported in this run: `console`,
  `response`, `metric`.
- Web vital samples per tag in lesson 12.7 (from `--out json`): 6 each for cls/fcp/lcp/ttfb on home, login, admin;
  INP 6 samples, all on admin (the last page before close), all value 0.

## Added by lane 7 (lane box i-0xxxxxxxxxxxxxxxx, k6 v2.4.0, 2026-11-19, own QuickPizza, nothing else loading it)

All lesson files re-run headless (01-07, 09, the BREAK run, the Studio HTTP export, the Playwright original): all exit 0
except BREAK (thresholds crossed, as designed). Numbers moved a little (LCP 120-240 ms; checks order in the summary
for 04 is desktop first, then phone). New live demo for the thresholds-per-page lesson:

```
$ sed "s/lcp{page:home}/lcp{page:hmoe}/" 07_thresholds_per_page.js > /tmp/typo.js; k6 run -q /tmp/typo.js > /tmp/typo.out 2>&1; echo "exit code: $?"; grep -A1 hmoe /tmp/typo.out
exit code: 0
    browser_web_vital_lcp{page:hmoe}
    ✓ 'p(75)<1500' p(75)=0s
```

### 08 hybrid, heavy, on the lane box's own QuickPizza

```
$ K6_BROWSER_HEADLESS=true k6 run -e API_VUS=500 -e BROWSERS=5 08_hybrid_api_plus_browser.js
level=error msg="Uncaught (in promise) waiting for \"#recommendations\": timed out after 30000ms" (5 times)
    ✗ 'rate>0.99' rate=27.88%                      (checks)
    ✗ 'p(95)<500' p(95)=2.93s                      (http_req_duration{scenario:api_load})
    ✗ 'rate<0.01' rate=72.13%                      (http_req_failed{scenario:api_load})
    ✓ 'p(75)<2500' p(75)=337ms                     (browser_web_vital_lcp)
    ✓ 'p(75)<200' p(75)=24ms                       (browser_web_vital_inp)
    ✗ api: pizza is 200   ↳ 27% — ✓ 2177 / ✗ 5637
    http_req_failed................: 72.13% 5637 out of 7814
    vus_max........................: 505
level=error msg="thresholds on metrics 'checks, http_req_duration{scenario:api_load}, http_req_failed{scenario:api_load}' have been crossed"
exit 99
```
Same picture as the build-box run: the API breaks, LCP stays "good".
