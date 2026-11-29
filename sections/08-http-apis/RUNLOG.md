# RUNLOG: 08-http-apis

Recorded on the build box (`k6 v2.4.0`, linux/amd64) on 2026-11-18, from `~/k6c/a4/sections/08-http-apis/`.
Targets: the shared QuickPizza on `localhost:3333`, the Section 8 helper server on `18100`/`18101` (`./helpers/start.sh`).
Output is real. Blank lines, the k6 banner and progress-bar lines are removed; long outputs keep the first console lines and the tail.

## 8.1

`final` $ `k6 run 01_http_json_refresher.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       824.951596/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ status is 200
    ✓ body is JSON
    ✓ tools is not empty
    HTTP
    http_req_duration..............: avg=495.16µs min=218.56µs med=429.28µs max=1.01ms p(90)=787.14µs p(95)=903.39µs
      { expected_response:true }...: avg=558.86µs min=218.56µs med=438.37µs max=1.01ms p(90)=903.39µs p(95)=961.52µs
    http_req_failed................: 40.00% 2 out of 5
    http_reqs......................: 5      1374.919327/s
    EXECUTION
    iteration_duration.............: avg=3.53ms   min=3.53ms   med=3.53ms   max=3.53ms p(90)=3.53ms   p(95)=3.53ms  
    iterations.....................: 1      274.983865/s
    NETWORK
    data_received..................: 857 B  236 kB/s
    data_sent......................: 529 B  146 kB/s
INFO "status: 200 200 OK"
INFO "4xx: 401 401 Unauthorized | 5xx: 503 503 Service Unavailable"
INFO "content-type: application/json"
INFO "body is a string: {\"tools\":[\"Knife\",\"Pizza cutter\",\"Scissors\"]}\n"
INFO "tools is an array of 3, first one: Knife"
INFO "server saw: {\"crust\":\"thin \\u0026 crispy\",\"size\":\"large\"}\n"
INFO "server saw headers: {\"Accept\":\"application/json\",\"Host\":\"localhost:3333\",\"User-Agent\":\"Grafana k6/2.4.0\",\"X-Course\":\"k6-masterclass\"}"
INFO "duration: 1.02 ms, waiting: 0.87 ms"
exit code: 0
```

## 8.2

`final` $ `k6 run 02_post_register_user.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 4       29.208122/s
    checks_succeeded...: 100.00% 4 out of 4
    checks_failed......: 0.00%   0 out of 4
    ✓ register returns 201
    ✓ response has an id
    ✓ username is echoed back
    ✓ duplicate is rejected with 400
    HTTP
    http_req_duration..............: avg=45.04ms  min=774.12µs med=65.69ms  max=68.67ms  p(90)=68.07ms  p(95)=68.37ms 
      { expected_response:true }...: avg=68.67ms  min=68.67ms  med=68.67ms  max=68.67ms  p(90)=68.67ms  p(95)=68.67ms 
    http_req_failed................: 66.66% 2 out of 3
    http_reqs......................: 3      21.906091/s
    EXECUTION
    iteration_duration.............: avg=136.85ms min=136.85ms med=136.85ms max=136.85ms p(90)=136.85ms p(95)=136.85ms
    iterations.....................: 1      7.30203/s
    NETWORK
    data_received..................: 540 B  3.9 kB/s
    data_sent......................: 597 B  4.4 kB/s
INFO "register: 201 {\"id\":1517,\"username\":\"student_1_0_1795028907182\"}\n"
INFO "object as body: 400 {\"error\":\"invalid character 'p' looking for beginning of value\"}\n"
INFO "same user again: 400 {\"error\":\"username already taken\"}\n"
exit code: 0
```

## 8.3

`final` $ `k6 run 03_json_parsing_correlation.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 7       410.823847/s
    checks_succeeded...: 100.00% 7 out of 7
    checks_failed......: 0.00%   0 out of 7
    ✓ pizza ordered (200)
    ✓ pizza is vegetarian
    ✓ every topping is vegetarian
    ✓ tool is not scissors
    ✓ fetch by id returns 200
    ✓ same id came back
    ✓ same name came back
    HTTP
    http_req_duration..............: avg=8.06ms  min=1.22ms  med=8.06ms  max=14.91ms p(90)=13.54ms p(95)=14.22ms
      { expected_response:true }...: avg=8.06ms  min=1.22ms  med=8.06ms  max=14.91ms p(90)=13.54ms p(95)=14.22ms
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      117.378242/s
    EXECUTION
    iteration_duration.............: avg=16.91ms min=16.91ms med=16.91ms max=16.91ms p(90)=16.91ms p(95)=16.91ms
    iterations.....................: 1      58.689121/s
    NETWORK
    data_received..................: 1.7 kB 101 kB/s
    data_sent......................: 381 B  22 kB/s
INFO "id=10122 name=\"A Shy Siciliana\" calories=475"
INFO "first topping: Asparagus, toppings: 8"
exit code: 0
```

## 8.4

`final` $ `k6 run 04_token_login_auth.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 9       64.958126/s
    checks_succeeded...: 100.00% 9 out of 9
    checks_failed......: 0.00%   0 out of 9
    ✓ no token gives 401
    ✓ login returns 200
    ✓ with token: 200
    ✓ ratings is an array
    ✓ wrong password gives 401
    HTTP
    http_req_duration..............: avg=17.14ms min=310.07µs med=500.29µs max=68.17ms  p(90)=66.77ms  p(95)=67.47ms 
      { expected_response:true }...: avg=33.87ms min=517.55µs med=33.41ms  max=68.17ms  p(90)=67.57ms  p(95)=67.87ms 
    http_req_failed................: 50.00% 4 out of 8
    http_reqs......................: 8      57.740557/s
    EXECUTION
    iteration_duration.............: avg=69.21ms min=1.5ms    med=69.21ms  max=136.92ms p(90)=123.38ms p(95)=130.15ms
    iterations.....................: 2      14.435139/s
    NETWORK
    data_received..................: 1.3 kB 9.1 kB/s
    data_sent......................: 1.2 kB 8.9 kB/s
INFO "VU 1 logged in, token starts with 6rMT..."
INFO "VU 1 iteration 1: reusing the token"
exit code: 0
```

## 8.5

`final` $ `k6 run 05_full_flow.js`

```text
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=93.49ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 225     10.620326/s
    checks_succeeded...: 100.00% 225 out of 225
    checks_failed......: 0.00%   0 out of 225
    ✓ registered (201)
    ✓ logged in (200)
    ✓ pizza ordered (200)
    ✓ pizza has a name
    ✓ rating created (201)
    ✓ rating is for our pizza
    ✓ ratings listed (200)
    ✓ exactly one rating
    ✓ it is our pizza
    HTTP
    http_req_duration..............: avg=42.48ms min=523.97µs med=66.17ms max=114.74ms p(90)=79.33ms p(95)=93.49ms
      { expected_response:true }...: avg=42.48ms min=523.97µs med=66.17ms max=114.74ms p(90)=79.33ms p(95)=93.49ms
    http_req_failed................: 0.00% 0 out of 125
    http_reqs......................: 125   5.900181/s
    EXECUTION
    iteration_duration.............: avg=4.21s   min=4.15s    med=4.22s   max=4.26s    p(90)=4.24s   p(95)=4.25s  
    iterations.....................: 25    1.180036/s
    vus............................: 4     min=4        max=5
    vus_max........................: 5     min=5        max=5
    NETWORK
    data_received..................: 36 kB 1.7 kB/s
    data_sent......................: 24 kB 1.1 kB/s
exit code: 0
```

## 8.6

`final` $ `k6 run 06_put_patch_delete_redirects_headers.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 6       41.022746/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ PUT 200, stars now 4
    ✓ PATCH 200, stars 2, pizza kept
    ✓ DELETE 204, no body
    ✓ GET after delete is 404
    ✓ 301 with Location /menu
    ✓ chain ends on /landing
    HTTP
    http_req_duration..............: avg=10.26ms min=125.11µs med=685.32µs max=69.82ms p(90)=47.07ms p(95)=67.65ms
      { expected_response:true }...: avg=10.98ms min=125.11µs med=645.76µs max=69.82ms p(90)=53.54ms p(95)=67.82ms
    http_req_failed................: 7.14%  1 out of 14
    http_reqs......................: 14     95.719741/s
    EXECUTION
    iteration_duration.............: avg=8.77ms  min=8.77ms   med=8.77ms   max=8.77ms  p(90)=8.77ms  p(95)=8.77ms 
    iterations.....................: 1      6.837124/s
    NETWORK
    data_received..................: 2.1 kB 15 kB/s
    data_sent......................: 2.0 kB 14 kB/s
INFO "followed: status=200 final url=http://localhost:18100/menu"
INFO "not followed: status=301 Location=/menu"
exit code: 0
```

## 8.6 extra (http.query)

`final` $ `k6 run 06b_http_query.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 4       1110.750426/s
    checks_succeeded...: 100.00% 4 out of 4
    checks_failed......: 0.00%   0 out of 4
    ✓ QUERY returns 200
    ✓ all results are vegetarian
    ✓ all results cost 12 or less
    ✓ request method is QUERY
    HTTP
    http_req_duration..............: avg=1.03ms min=472.46µs med=1.03ms max=1.59ms p(90)=1.47ms p(95)=1.53ms
      { expected_response:true }...: avg=1.59ms min=1.59ms   med=1.59ms max=1.59ms p(90)=1.59ms p(95)=1.59ms
    http_req_failed................: 50.00% 1 out of 2
    http_reqs......................: 2      555.375213/s
    EXECUTION
    iteration_duration.............: avg=3.06ms min=3.06ms   med=3.06ms max=3.06ms p(90)=3.06ms p(95)=3.06ms
    iterations.....................: 1      277.687606/s
    NETWORK
    data_received..................: 436 B  121 kB/s
    data_sent......................: 298 B  83 kB/s
INFO "method sent: QUERY, status: 200"
INFO "found 2: Margherita,Funghi"
INFO "QuickPizza answers QUERY with 405 405 Method Not Allowed"
exit code: 0
```

## 8.7

`final` $ `k6 run 07_cookies_sessions.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 8       28.111645/s
    checks_succeeded...: 100.00% 8 out of 8
    checks_failed......: 0.00%   0 out of 8
    ✓ server received both cookies
    ✓ login sets the session cookie
    ✓ cookie alone authenticates (200)
    ✓ after logout: 401
    HTTP
    http_req_duration..............: avg=14.06ms  min=174.85µs med=452.21µs max=70.58ms  p(90)=68.04ms  p(95)=68.37ms 
      { expected_response:true }...: avg=17.49ms  min=174.85µs med=496.05µs max=70.58ms  p(90)=68.13ms  p(95)=68.84ms 
    http_req_failed................: 20.00% 4 out of 20
    http_reqs......................: 20     70.279112/s
    EXECUTION
    iteration_duration.............: avg=142.21ms min=140.03ms med=142.21ms max=144.38ms p(90)=143.95ms p(95)=144.17ms
    iterations.....................: 2      7.027911/s
    NETWORK
    data_received..................: 3.7 kB 13 kB/s
    data_sent......................: 3.8 kB 13 kB/s
INFO "iteration 0 starts with jar: {}"
INFO "Set-Cookie seen in the response: [\"theme\",\"lang\"]"
INFO "login without csrf field: 401 {\"error\":\"invalid csrf token\"}"
INFO "server now sees: lang, once, promo, qp_user_token, theme"
INFO "iteration 1 starts with jar: {}"
INFO "Set-Cookie seen in the response: [\"theme\",\"lang\"]"
INFO "login without csrf field: 401 {\"error\":\"invalid csrf token\"}"
INFO "server now sees: lang, once, promo, qp_user_token, theme"
exit code: 0
```

## 8.8

`final` $ `k6 run 08_batch_parallel.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       0.83881/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ all four parts loaded
    ✓ doughs came back
    ✓ GET and POST both 200
    HTTP
    http_req_duration..............: avg=378.76ms min=537.32µs med=500.98ms max=501.67ms p(90)=501.45ms p(95)=501.51ms
      { expected_response:true }...: avg=378.76ms min=537.32µs med=500.98ms max=501.67ms p(90)=501.45ms p(95)=501.51ms
    http_req_failed................: 0.00%  0 out of 24
    http_reqs......................: 24     6.710483/s
    EXECUTION
    iteration_duration.............: avg=3.57s    min=3.57s    med=3.57s    max=3.57s    p(90)=3.57s    p(95)=3.57s   
    iterations.....................: 1      0.279603/s
    vus............................: 1      min=1       max=1
    vus_max........................: 1      min=1       max=1
    NETWORK
    data_received..................: 3.9 kB 1.1 kB/s
    data_sent......................: 2.3 kB 638 B/s
INFO "4 requests one after another: 2005 ms"
INFO "4 requests in one batch: 501 ms, statuses 200,200,200,200"
INFO "10 requests in one batch, 6 per host at a time: 1003 ms"
exit code: 0
```

## 8.9

`final` $ `k6 run 09_file_upload.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 7       1433.653291/s
    checks_succeeded...: 100.00% 7 out of 7
    checks_failed......: 0.00%   0 out of 7
    ✓ upload accepted (201)
    ✓ file name arrived
    ✓ size matches
    ✓ content is identical (sha256)
    ✓ text field arrived too
    ✓ two files received
    ✓ echo contains the file name
    HTTP
    http_req_duration..............: avg=999.49µs min=625.88µs med=701.4µs max=1.67ms p(90)=1.47ms p(95)=1.57ms
      { expected_response:true }...: avg=999.49µs min=625.88µs med=701.4µs max=1.67ms p(90)=1.47ms p(95)=1.57ms
    http_req_failed................: 0.00%  0 out of 3
    http_reqs......................: 3      614.422839/s
    EXECUTION
    iteration_duration.............: avg=4.71ms   min=4.71ms   med=4.71ms  max=4.71ms p(90)=4.71ms p(95)=4.71ms
    iterations.....................: 1      204.807613/s
    NETWORK
    data_received..................: 1.4 kB 292 kB/s
    data_sent......................: 2.0 kB 402 kB/s
INFO "upload: 201 {\"files\":[{\"field\":\"photo\",\"filename\":\"pizza.png\",\"contentType\":\"image/png\",\"size\":74,\"sha256\":\"c75ca4faf0f7f797163bd227559ff0f9e621cf41e2acc15f28e20d46f71728b2\"}],\"fields\":{\"title\":\"Pizz
INFO "request Content-Type: multipart/form-data; boundary=5fafa7c042d5e9fea1839da1fa0ff3f0f657a35640493aadd68e6f3d47c7"
INFO "first lines of the body:\n--5fafa7c042d5e9fea1839da1fa0ff3f0f657a35640493aadd68e6f3d47c7\nContent-Disposition: form-data; name=\"notes\"; filename=\"notes.txt\"\nContent-Type: text/plain\n"
exit code: 0
```

## 8.10 run 1 (defaults)

`final` $ `k6 run 10_tuning_timeouts_reuse_discard.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       2.983066/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ timed out: status 0, code 1050
    ✓ connection count matches the option
    ✓ kept the one body we need
    HTTP
    http_req_duration..............: avg=125.49ms min=154.71µs med=273µs    max=1s     p(90)=301.05ms p(95)=650.92ms
      { expected_response:true }...: avg=447.15µs min=154.71µs med=241.86µs max=1.17ms p(90)=985.81µs p(95)=1.07ms  
    http_req_failed................: 12.50% 1 out of 8
    http_reqs......................: 8      7.954842/s
    EXECUTION
    iteration_duration.............: avg=1s       min=1s       med=1s       max=1s     p(90)=1s       p(95)=1s      
    iterations.....................: 1      0.994355/s
    vus............................: 1      min=1      max=1
    vus_max........................: 1      min=1      max=1
    NETWORK
    data_received..................: 201 kB 200 kB/s
    data_sent......................: 631 B  627 B/s
WARN "Request Failed" error="Get \"http://localhost:3333/api/delay/3\": request timeout"
INFO "timeout: status=0 error=\"request timeout\" error_code=1050"
INFO "5 requests used 1 connection(s): 1,1,1,1,1"
INFO "200 kB download: status=200 body kept=true"
exit code: 0
```

## 8.10 run 2 (no connection reuse)

`final` $ `k6 run -e REUSE=off 10_tuning_timeouts_reuse_discard.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       2.981291/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ timed out: status 0, code 1050
    ✓ connection count matches the option
    ✓ kept the one body we need
    HTTP
    http_req_duration..............: avg=125.46ms min=156.46µs med=364.97µs max=1s     p(90)=300.88ms p(95)=650.46ms
      { expected_response:true }...: avg=521.37µs min=156.46µs med=303.15µs max=1.24ms p(90)=1.09ms   p(95)=1.17ms  
    http_req_failed................: 12.50% 1 out of 8
    http_reqs......................: 8      7.950109/s
    EXECUTION
    iteration_duration.............: avg=1s       min=1s       med=1s       max=1s     p(90)=1s       p(95)=1s      
    iterations.....................: 1      0.993764/s
    vus............................: 1      min=1      max=1
    vus_max........................: 1      min=1      max=1
    NETWORK
    data_received..................: 201 kB 200 kB/s
    data_sent......................: 783 B  778 B/s
WARN "Request Failed" error="Get \"http://localhost:3333/api/delay/3\": request timeout"
INFO "timeout: status=0 error=\"request timeout\" error_code=1050"
INFO "5 requests used 5 connection(s): 2,3,4,5,6"
INFO "200 kB download: status=200 body kept=true"
exit code: 0
```

## 8.10 run 3 (discard bodies)

`final` $ `k6 run -e DISCARD=on 10_tuning_timeouts_reuse_discard.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       2.985975/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ timed out: status 0, code 1050
    ✓ connection count matches the option
    ✓ kept the one body we need
    HTTP
    http_req_duration..............: avg=125.34ms min=114.67µs med=233.54µs max=999.96ms p(90)=300.65ms p(95)=650.31ms
      { expected_response:true }...: avg=399.54µs min=114.67µs med=218.27µs max=954.69µs p(90)=934.58µs p(95)=944.64µs
    http_req_failed................: 12.50% 1 out of 8
    http_reqs......................: 8      7.962599/s
    EXECUTION
    iteration_duration.............: avg=1s       min=1s       med=1s       max=1s       p(90)=1s       p(95)=1s      
    iterations.....................: 1      0.995325/s
    vus............................: 1      min=1      max=1
    vus_max........................: 1      min=1      max=1
    NETWORK
    data_received..................: 201 kB 200 kB/s
    data_sent......................: 631 B  628 B/s
WARN "Request Failed" error="Get \"http://localhost:3333/api/delay/3\": request timeout"
INFO "timeout: status=0 error=\"request timeout\" error_code=1050"
INFO "5 requests used 1 connection(s): 7,7,7,7,7"
INFO "200 kB download: status=200 body kept=false"
exit code: 0
```

## 8.11 run 1 (fails on purpose: self-signed)

`final` $ `k6 run 11_tls_self_signed.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       276.755806/s
    checks_succeeded...: 0.00%   0 out of 3
    checks_failed......: 100.00% 3 out of 3
    ✗ https request succeeded
      ↳  0% — ✓ 0 / ✗ 1
    ✗ TLS 1.2 or newer
      ↳  0% — ✓ 0 / ✗ 1
    ✗ second request reused the TLS session
      ↳  0% — ✓ 0 / ✗ 1
    HTTP
    http_req_duration....: avg=0s      min=0s      med=0s      max=0s      p(90)=0s      p(95)=0s     
    http_req_failed......: 100.00% 2 out of 2
    http_reqs............: 2       184.50387/s
    EXECUTION
    iteration_duration...: avg=10.69ms min=10.69ms med=10.69ms max=10.69ms p(90)=10.69ms p(95)=10.69ms
    iterations...........: 1       92.251935/s
    NETWORK
    data_received........: 2.9 kB  265 kB/s
    data_sent............: 3.1 kB  286 kB/s
WARN "Request Failed" error="Get \"https://localhost:18101/health\": tls: failed to verify certificate: x509: certificate signed by unknown authority"
INFO "status=0 error_code=1310 error=\"x509: unknown authority\""
INFO "tls_version= cipher= protocol="
WARN "Request Failed" error="Get \"https://localhost:18101/health\": tls: failed to verify certificate: x509: certificate signed by unknown authority"
INFO "handshake first request: 0.00 ms, second: 0.00 ms"
exit code: 0
```

## 8.11 run 2 (insecureSkipTLSVerify)

`final` $ `k6 run -e INSECURE=true 11_tls_self_signed.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       696.387559/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ https request succeeded
    ✓ TLS 1.2 or newer
    ✓ second request reused the TLS session
    HTTP
    http_req_duration..............: avg=749.21µs min=708.26µs med=749.21µs max=790.16µs p(90)=781.97µs p(95)=786.07µs
      { expected_response:true }...: avg=749.21µs min=708.26µs med=749.21µs max=790.16µs p(90)=781.97µs p(95)=786.07µs
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      464.258373/s
    EXECUTION
    iteration_duration.............: avg=4.18ms   min=4.18ms   med=4.18ms   max=4.18ms   p(90)=4.18ms   p(95)=4.18ms  
    iterations.....................: 1      232.129186/s
    NETWORK
    data_received..................: 2.4 kB 555 kB/s
    data_sent......................: 1.8 kB 417 kB/s
INFO "status=200 error_code=0 error=\"\""
INFO "tls_version=tls1.3 cipher=TLS_AES_256_GCM_SHA384 protocol=HTTP/1.1"
INFO "handshake first request: 1.73 ms, second: 0.00 ms"
exit code: 0
```

## 8.11 run 3 (trust the certificate, verification on)

`final` $ `SSL_CERT_FILE=../helpers/certs/server.crt k6 run 11_tls_self_signed.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 3       429.490723/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ https request succeeded
    ✓ TLS 1.2 or newer
    ✓ second request reused the TLS session
    HTTP
    http_req_duration..............: avg=558.6µs min=233.18µs med=558.6µs max=884.03µs p(90)=818.94µs p(95)=851.48µs
      { expected_response:true }...: avg=558.6µs min=233.18µs med=558.6µs max=884.03µs p(90)=818.94µs p(95)=851.48µs
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      286.327149/s
    EXECUTION
    iteration_duration.............: avg=6.84ms  min=6.84ms   med=6.84ms  max=6.84ms   p(90)=6.84ms   p(95)=6.84ms  
    iterations.....................: 1      143.163574/s
    NETWORK
    data_received..................: 2.4 kB 342 kB/s
    data_sent......................: 1.8 kB 257 kB/s
INFO "status=200 error_code=0 error=\"\""
INFO "tls_version=tls1.3 cipher=TLS_AES_256_GCM_SHA384 protocol=HTTP/1.1"
INFO "handshake first request: 4.92 ms, second: 0.00 ms"
exit code: 0
```

## 8.12 (threshold fails on purpose, exit 99)

`final` $ `k6 run 12_expected_statuses_response_callback.js`

```text
  █ THRESHOLDS 
    http_req_duration{expected_response:true}
    ✓ 'p(95)<500' p(95)=624.52µs
    http_req_failed
    ✗ 'rate<0.30' rate=40.00%
  █ TOTAL RESULTS 
    checks_total.......: 2       555.939772/s
    checks_succeeded...: 100.00% 2 out of 2
    checks_failed......: 0.00%   0 out of 2
    ✓ 404 is the answer we wanted
    ✓ no token: 401
    HTTP
    http_req_duration..............: avg=375.47µs min=270.51µs med=332.39µs max=653.54µs p(90)=508.41µs p(95)=580.98µs
      { expected_response:true }...: avg=455.68µs min=350.21µs med=363.28µs max=653.54µs p(90)=595.49µs p(95)=624.52µs
    http_req_failed................: 40.00% 2 out of 5
    http_reqs......................: 6      1667.819315/s
    EXECUTION
    iteration_duration.............: avg=3.42ms   min=3.42ms   med=3.42ms   max=3.42ms   p(90)=3.42ms   p(95)=3.42ms  
    iterations.....................: 1      277.969886/s
    NETWORK
    data_received..................: 654 B  182 kB/s
    data_sent......................: 501 B  139 kB/s
INFO "statuses: 200 404 503 401 200"
INFO "expect in the summary: http_reqs 6, http_req_failed 40.00% 2 out of 5"
ERRO "thresholds on metrics 'http_req_failed' have been crossed"
exit code: 99
```

## 8.13 run 1 (all pass)

`final` $ `K6_TESTING_COLORIZE=false k6 run 13_expect_assertions.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 6       27.914589/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ registered (201)
    HTTP
    http_req_duration..............: avg=69.1ms  min=68.39ms med=68.96ms max=70.76ms p(90)=69.88ms p(95)=70.32ms
      { expected_response:true }...: avg=69.1ms  min=68.39ms med=68.96ms max=70.76ms p(90)=69.88ms p(95)=70.32ms
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      27.914589/s
    EXECUTION
    iteration_duration.............: avg=71.21ms min=70.09ms med=70.66ms max=73.47ms p(90)=72.65ms p(95)=73.06ms
    iterations.....................: 6      27.914589/s
    NETWORK
    data_received..................: 1.1 kB 4.9 kB/s
    data_sent......................: 1.2 kB 5.4 kB/s
INFO "VU 2 finished iteration 0"
INFO "VU 1 finished iteration 0"
INFO "VU 2 finished iteration 1"
INFO "VU 1 finished iteration 1"
INFO "VU 2 finished iteration 2"
INFO "VU 1 finished iteration 2"
exit code: 0
```

## 8.13 run 2 (soft assertion fails, exit 110)

`final` $ `K6_TESTING_COLORIZE=false k6 run -e BREAK=soft 13_expect_assertions.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 6       26.874843/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ registered (201)
    HTTP
    http_req_duration..............: avg=71.04ms min=68.06ms med=70.41ms max=74.47ms p(90)=74.37ms p(95)=74.42ms
      { expected_response:true }...: avg=71.04ms min=68.06ms med=70.41ms max=74.47ms p(90)=74.37ms p(95)=74.42ms
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      26.874843/s
    EXECUTION
    iteration_duration.............: avg=73.58ms min=69.57ms med=72.96ms max=77.6ms  p(90)=76.79ms p(95)=77.2ms 
    iterations.....................: 6      26.874843/s
    NETWORK
    data_received..................: 1.1 kB 4.8 kB/s
    data_sent......................: 1.2 kB 5.2 kB/s
ERRO "test marked as failed: \n\n   Error: registering a user must answer 201 Created\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:58:77\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_
INFO "VU 2 finished iteration 0"
ERRO "test marked as failed: \n\n   Error: registering a user must answer 201 Created\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:58:77\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_
INFO "VU 1 finished iteration 0"
ERRO "test marked as failed: \n\n   Error: registering a user must answer 201 Created\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:58:77\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_
INFO "VU 1 finished iteration 1"
ERRO "test marked as failed: \n\n   Error: registering a user must answer 201 Created\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:58:77\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_
INFO "VU 2 finished iteration 1"
ERRO "test marked as failed: \n\n   Error: registering a user must answer 201 Created\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:58:77\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_
INFO "VU 1 finished iteration 2"
ERRO "test marked as failed: \n\n   Error: registering a user must answer 201 Created\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:58:77\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_
INFO "VU 2 finished iteration 2"
ERRO "test run was marked as failed"
exit code: 110
```

## 8.13 run 3 (hard assertion aborts, exit 108)

`final` $ `K6_TESTING_COLORIZE=false k6 run -e BREAK=hard 13_expect_assertions.js`

```text
  █ TOTAL RESULTS 
    HTTP
    http_req_duration..............: avg=70.38ms min=69.14ms med=70.38ms max=71.62ms p(90)=71.37ms p(95)=71.49ms
      { expected_response:true }...: avg=70.38ms min=69.14ms med=70.38ms max=71.62ms p(90)=71.37ms p(95)=71.49ms
    http_req_failed................: 0.00% 0 out of 2
    http_reqs......................: 2     27.151997/s
    EXECUTION
    iteration_duration.............: avg=73.28ms min=73.28ms med=73.28ms max=73.28ms p(90)=73.28ms p(95)=73.28ms
    iterations.....................: 1     13.575999/s
    NETWORK
    data_received..................: 354 B 4.8 kB/s
    data_sent......................: 390 B 5.3 kB/s
ERRO "test aborted: \n\n   Error: this hard assertion stops the test\n      At: /home/ubuntu/k6c/a4/sections/08-http-apis/final/13_expect_assertions.js:67:66\n\nExpected: 200\nReceived: 201\n\nFilename: 13_expect_assertions.js\n  
exit code: 108
```

## 8.14

`final` $ `k6 run 14_api_client_refactor.js`

```text
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    http_req_duration
    ✓ 'p(95)<500' p(95)=89.26ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 150     7.092272/s
    checks_succeeded...: 100.00% 150 out of 150
    checks_failed......: 0.00%   0 out of 150
    ✓ POST /api/users -> 201
    ✓ POST /api/users/token/login -> 200
    ✓ POST /api/pizza -> 200
    ✓ POST /api/ratings -> 201
    ✓ GET /api/ratings/{id} -> 200
    ✓ DELETE /api/ratings/{id} -> 204
    HTTP
    http_req_duration..............: avg=36.06ms min=578.03µs med=11.06ms max=118.32ms p(90)=76.11ms p(95)=89.26ms
      { expected_response:true }...: avg=36.06ms min=578.03µs med=11.06ms max=118.32ms p(90)=76.11ms p(95)=89.26ms
    http_req_failed................: 0.00% 0 out of 150
    http_reqs......................: 150   7.092272/s
    EXECUTION
    iteration_duration.............: avg=4.21s   min=4.16s    med=4.22s   max=4.26s    p(90)=4.25s   p(95)=4.25s  
    iterations.....................: 25    1.182045/s
    vus............................: 5     min=5        max=5
    vus_max........................: 5     min=5        max=5
    NETWORK
    data_received..................: 38 kB 1.8 kB/s
    data_sent......................: 28 kB 1.3 kB/s
exit code: 0
```

## Assignment 8.1

`assignments/01-make-a-post` $ `k6 run solution.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 30      71.653156/s
    checks_succeeded...: 100.00% 30 out of 30
    checks_failed......: 0.00%   0 out of 30
    ✓ status is 201
    ✓ id is a positive number
    ✓ username matches
    ✓ duplicate gives 400
    ✓ error says already taken
    HTTP
    http_req_duration..............: avg=69.15ms  min=65.88ms  med=69.42ms  max=73.43ms  p(90)=71.66ms  p(95)=72.5ms  
      { expected_response:true }...: avg=70.29ms  min=68.33ms  med=70.13ms  max=73.43ms  p(90)=72.19ms  p(95)=72.81ms 
    http_req_failed................: 50.00% 6 out of 12
    http_reqs......................: 12     28.661262/s
    EXECUTION
    iteration_duration.............: avg=138.81ms min=134.93ms med=137.55ms max=145.99ms p(90)=143.94ms p(95)=144.97ms
    iterations.....................: 6      14.330631/s
    NETWORK
    data_received..................: 2.0 kB 4.9 kB/s
    data_sent......................: 2.3 kB 5.5 kB/s
exit code: 0
```

## Assignment 8.2

`assignments/02-create-a-resource` $ `k6 run solution.js`

```text
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 180     16.390118/s
    checks_succeeded...: 100.00% 180 out of 180
    checks_failed......: 0.00%   0 out of 180
    ✓ order is 200
    ✓ pizza is vegetarian
    ✓ rating is 201
    ✓ rating has an id
    ✓ rating points at our pizza
    ✓ stars are what we sent
    HTTP
    http_req_duration..............: avg=36.83ms min=1.16ms med=25.12ms max=108.2ms p(90)=99.74ms p(95)=104.99ms
      { expected_response:true }...: avg=36.83ms min=1.16ms med=25.12ms max=108.2ms p(90)=99.74ms p(95)=104.99ms
    http_req_failed................: 0.00% 0 out of 62
    http_reqs......................: 62    5.645485/s
    EXECUTION
    iteration_duration.............: avg=1.07s   min=1.02s  med=1.07s   max=1.11s   p(90)=1.1s    p(95)=1.11s   
    iterations.....................: 30    2.731686/s
    vus............................: 3     min=3       max=3
    vus_max........................: 3     min=3       max=3
    NETWORK
    data_received..................: 29 kB 2.6 kB/s
    data_sent......................: 12 kB 1.1 kB/s
exit code: 0
```

## Assignment 8.3

`assignments/03-retrieve-after-creation` $ `k6 run solution.js`

```text
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    http_req_failed
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 70      403.281269/s
    checks_succeeded...: 100.00% 70 out of 70
    checks_failed......: 0.00%   0 out of 70
    ✓ created (201)
    ✓ retrieved (200)
    ✓ same id, 5 stars, pizza 1
    ✓ patched (200)
    ✓ now 1 star, pizza untouched
    ✓ deleted (204)
    ✓ gone (404)
    HTTP
    http_req_duration..............: avg=5.29ms min=464.6µs med=827.54µs max=72.43ms  p(90)=2.07ms   p(95)=58.53ms 
      { expected_response:true }...: avg=5.29ms min=464.6µs med=827.54µs max=72.43ms  p(90)=2.07ms   p(95)=58.53ms 
    http_req_failed................: 0.00%  0 out of 64
    http_reqs......................: 64     368.714303/s
    EXECUTION
    iteration_duration.............: avg=34.6ms min=5.34ms  med=6.35ms   max=149.15ms p(90)=148.21ms p(95)=148.68ms
    iterations.....................: 10     57.61161/s
    NETWORK
    data_received..................: 9.2 kB 53 kB/s
    data_sent......................: 11 kB  63 kB/s
exit code: 0
```

# Lane 6 additions (2026-11-18): lesson split 9.7 / 9.8, check renamed in the TLS lesson

## 06_put_patch_delete.js (lane 6 box, 2026-11-18)

`final` $ `k6 run 06_put_patch_delete.js`

```text
time="2026-11-19T00:16:27Z" level=info msg="created: 201 {\"id\":204,\"stars\":5,\"pizza_id\":1}" source=console
time="2026-11-19T00:16:27Z" level=info msg="PUT: 200 {\"id\":204,\"stars\":4,\"pizza_id\":1}" source=console
time="2026-11-19T00:16:27Z" level=info msg="PATCH: 200 {\"id\":204,\"stars\":2,\"pizza_id\":1}" source=console
time="2026-11-19T00:16:27Z" level=info msg="DELETE: 204 body=null" source=console
  █ TOTAL RESULTS 
    checks_total.......: 5       40.489142/s
    checks_succeeded...: 100.00% 5 out of 5
    checks_failed......: 0.00%   0 out of 5
    ✓ PUT 200, stars now 4
    ✓ same PUT again, same result
    ✓ PATCH 200, stars 2, pizza kept
    ✓ DELETE 204, no body
    ✓ GET after delete is 404
    HTTP
    http_req_duration..............: avg=15.17ms min=471.03µs med=709.9µs max=59.18ms p(90)=58.2ms p(95)=58.69ms
      { expected_response:true }...: avg=15.17ms min=471.03µs med=709.9µs max=59.18ms p(90)=58.2ms p(95)=58.69ms
    http_req_failed................: 0.00%  0 out of 8
    http_reqs......................: 8      64.782627/s
    EXECUTION
    iteration_duration.............: avg=5.49ms  min=5.49ms   med=5.49ms  max=5.49ms  p(90)=5.49ms p(95)=5.49ms 
    iterations.....................: 1      8.097828/s
    NETWORK
    data_received..................: 1.2 kB 9.5 kB/s
    data_sent......................: 1.5 kB 12 kB/s
default ✓ [ 100% ] 1 VUs  00m00.0s/10m0s  1/1 iters, 1 per VU
exit code: 0
```

## 06c_redirects_headers.js (lane 6 box, 2026-11-18)

`final` $ `k6 run 06c_redirects_headers.js`

```text
time="2026-11-19T00:16:27Z" level=info msg="headers sent back: Content-Length, Content-Type, Date, Vary" source=console
time="2026-11-19T00:16:27Z" level=info msg="Content-Type: application/json" source=console
time="2026-11-19T00:16:27Z" level=info msg="content-type (lower case): undefined" source=console
time="2026-11-19T00:16:27Z" level=info msg="followed: status=200 final url=http://localhost:18100/menu" source=console
time="2026-11-19T00:16:27Z" level=info msg="not followed: status=301 Location=/menu" source=console
  █ TOTAL RESULTS 
    checks_total.......: 3       675.486114/s
    checks_succeeded...: 100.00% 3 out of 3
    checks_failed......: 0.00%   0 out of 3
    ✓ answer is JSON
    ✓ 301 with Location /menu
    ✓ chain ends on /landing
    HTTP
    http_req_duration..............: avg=363.76µs min=128.88µs med=278.57µs max=714.1µs p(90)=680.85µs p(95)=697.47µs
      { expected_response:true }...: avg=363.76µs min=128.88µs med=278.57µs max=714.1µs p(90)=680.85µs p(95)=697.47µs
    http_req_failed................: 0.00%  0 out of 8
    http_reqs......................: 8      1801.296303/s
    EXECUTION
    iteration_duration.............: avg=4.32ms   min=4.32ms   med=4.32ms   max=4.32ms  p(90)=4.32ms   p(95)=4.32ms  
    iterations.....................: 1      225.162038/s
    NETWORK
    data_received..................: 1.4 kB 311 kB/s
    data_sent......................: 847 B  191 kB/s
default ✓ [ 100% ] 1 VUs  00m00.0s/10m0s  1/1 iters, 1 per VU
exit code: 0
```

## 11_tls_self_signed.js run 1 after the check rename (lane 6 box)

```text
time="2026-11-19T00:16:27Z" level=warning msg="Request Failed" error="Get \"https://localhost:18101/health\": tls: failed to verify certificate: x509: certificate signed by unknown authority"
time="2026-11-19T00:16:27Z" level=info msg="status=0 error_code=1310 error=\"x509: unknown authority\"" source=console
time="2026-11-19T00:16:27Z" level=info msg="tls_version= cipher= protocol=" source=console
time="2026-11-19T00:16:27Z" level=warning msg="Request Failed" error="Get \"https://localhost:18101/health\": tls: failed to verify certificate: x509: certificate signed by unknown authority"
time="2026-11-19T00:16:27Z" level=info msg="handshake first request: 0.00 ms, second: 0.00 ms" source=console
    ✗ https request succeeded
      ↳  0% — ✓ 0 / ✗ 1
    ✗ TLS 1.2 or newer
      ↳  0% — ✓ 0 / ✗ 1
    ✗ second request: no new handshake
      ↳  0% — ✓ 0 / ✗ 1
default ✓ [ 100% ] 1 VUs  00m00.0s/10m0s  1/1 iters, 1 per VU
```
