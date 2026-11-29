# Prerequisites (new Section 4): run log

Lane 3 box (`i-0xxxxxxxxxxxxxxxx`, Ubuntu 24.04, Node 20.20.2), 2026-11-19 00:1x UTC, from
`~/k6c/pilot/repo/sections/04a-prerequisites/final/`, against the lane's own QuickPizza on port 3333.
The `time="..."` prefix of each console line is removed. Colour codes are removed from the last run.

k6: k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)

### 01_values_variables_objects.js
```
$ k6 run -q --summary-mode=disabled 01_values_variables_objects.js
level=info msg="attempts: 2, base url: http://localhost:3333" source=console
level=info msg="string number boolean null undefined" source=console
level=info msg="loose == : true | strict ===: false" source=console
level=info msg="converted: true" source=console
level=info msg="as text: 10.5 | as a number: 1.5" source=console
level=info msg="http://localhost:3333/api/pizza/42" source=console
level=info msg="10s application/json Token abcdef0123456789" source=console
level=info msg="1 key in the shared set, 2 in the copy" source=console
level=info msg="5 users for 30s" source=console
level=info msg="  vus = 5" source=console
level=info msg="  duration = 30s" source=console
level=info msg="settings.vus is now 10; re-assigning a const: TypeError" source=console
exit code: 0
```
### 02_arrays_loops.js
```
$ k6 run -q --summary-mode=disabled 02_arrays_loops.js
level=info msg="3 toppings, first: Pepperoni | last: Olives" source=console
level=info msg="true false" source=console
level=info msg="Pepperoni | Mushrooms | Olives | Basil" source=console
level=info msg="3 stages, the second holds 20 users for 40s" source=console
level=info msg="  dough 1: Thin, 100 kcal" source=console
level=info msg="  dough 2: Thick, 200 kcal" source=console
level=info msg="  dough 3: Stuffed, 300 kcal" source=console
level=info msg="  attempt 1 of 3" source=console
level=info msg="  attempt 2 of 3" source=console
level=info msg="  attempt 3 of 3" source=console
level=info msg="Thin, Thick, Stuffed | 2 light | 3 | undefined" source=console
level=info msg="all have calories? true" source=console
level=info msg="no gluten free dough, skipping that step" source=console
level=info msg="random: Thin | fixed for VU 1: Thin" source=console
exit code: 0
```
### 04_modules.js
```
$ k6 run -q --summary-mode=disabled 04_modules.js
level=info msg="http://localhost:3333 quotes: 200, pizza: The Bright Fungi e Olive" source=console
level=info msg="random dough: Stuffed" source=console
level=info msg="same function? true" source=console
level=info msg="http.get is a function, fetch is undefined" source=console
exit code: 0
```
### 05_json_parse_stringify.js
```
$ k6 run -q --summary-mode=disabled 05_json_parse_stringify.js
level=info msg="string -> object | Thin 100" source=console
level=info msg="{\"maxCaloriesPerSlice\":900,\"mustBeVegetarian\":true,\"excludedTools\":[\"Knife\"]}" source=console
level=info msg="{\n  \"name\": \"Thin\",\n  \"kcal\": 100\n}" source=console
level=info msg="body is a string; parsed by hand: 6 quotes" source=console
level=info msg="res.json(): 6 quotes" source=console
level=info msg="first quote: \"Pizza makes anything possible...\" - Ernest Hemingway" source=console
level=info msg="how many: 6" source=console
level=info msg="stringified body: 200, pizza \"An Empty Capricciosa\" with 7 ingredients" source=console
level=info msg="object as body:   400 {\"error\":\"invalid character 'e' looking for beginning of value\"}" source=console
level=info msg="not JSON (text/html; charset=utf-8): SyntaxError" source=console
level=info msg="the body starts with: <!doctype html>" source=console
exit code: 0
```
### 06_promises_async_await.js
```
$ k6 run -q --summary-mode=disabled 06_promises_async_await.js
level=info msg="one after the other: [ 200, 200 ] 2003 ms" source=console
level=info msg="with await         : 200 1001 ms" source=console
level=info msg="together           : [ 200, 200 ] 1001 ms" source=console
level=info msg="our own promise    : timer done" source=console
level=info msg="without await: status undefined (it is a Promise)" source=console
level=info msg="with await:    status 200" source=console
exit code: 0
```
### 03_functions_arrows.js
```
$ k6 run -q 03_functions_arrows.js
level=info msg="pause for 2.33 s" source=console
level=info msg="{ maxNumberOfToppings: 3, mustBeVegetarian: false } { maxNumberOfToppings: 5, mustBeVegetarian: true }" source=console
level=info msg="all three checks passed: true" source=console
level=info msg="quotes took 0 ms, status 200" source=console
  █ TOTAL RESULTS 
    checks_total.......: 4      1912.877973/s
    checks_succeeded...: 75.00% 3 out of 4
    checks_failed......: 25.00% 1 out of 4
    ✓ status is 200
    ✓ body is JSON
    ✓ has 6 quotes
    ✗ curly braces, no return
      ↳  0% — ✓ 0 / ✗ 1
    HTTP
    http_req_duration..............: avg=617.75µs min=593.85µs med=617.75µs max=641.64µs p(90)=636.86µs p(95)=639.25µs
      { expected_response:true }...: avg=617.75µs min=593.85µs med=617.75µs max=641.64µs p(90)=636.86µs p(95)=639.25µs
    http_req_failed................: 0.00%  0 out of 2
    http_reqs......................: 2      956.438986/s
    EXECUTION
    iteration_duration.............: avg=1.99ms   min=1.99ms   med=1.99ms   max=1.99ms   p(90)=1.99ms   p(95)=1.99ms  
    iterations.....................: 1      478.219493/s
    NETWORK
    data_received..................: 1.2 kB 591 kB/s
    data_sent......................: 160 B  77 kB/s
exit code: 0
```
### node 04_modules.js
```
$ node 04_modules.js
node:internal/modules/esm/resolve:873
  throw new ERR_MODULE_NOT_FOUND(packageName, fileURLToPath(base), null);
        ^

Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'k6' imported from /home/ubuntu/k6c/pilot/repo/sections/04a-prerequisites/final/04_modules.js
```
### 07_read_a_k6_script.js
```
$ k6 run -q 07_read_a_k6_script.js
level=info msg="teardown: the test ran for 21.3 s" source=console
     █ setup
       ✓ logged in
     █ browse
       ✓ quotes 200
     █ order
       ✓ pizza 200
       ✓ pizza has a name
   ✓ checks.........................: 100.00% ✓ 49       ✗ 0  
     data_received..................: 22 kB   1.0 kB/s
     data_sent......................: 5.4 kB  254 B/s
     group_duration.................: avg=31.7ms  min=672.31µs med=4.56ms  max=93.31ms  p(90)=85.04ms p(95)=86.92ms 
     http_req_blocked...............: avg=31.51µs min=4.29µs   med=6.74µs  max=359.53µs p(90)=90.78µs p(95)=178.8µs 
     http_req_connecting............: avg=18.76µs min=0s       med=0s      max=305.24µs p(90)=59.11µs p(95)=112.44µs
   ✓ http_req_duration..............: avg=30.54ms min=538.1µs  med=1.2ms   max=93.04ms  p(90)=84.38ms p(95)=86.52ms 
       { expected_response:true }...: avg=30.54ms min=538.1µs  med=1.2ms   max=93.04ms  p(90)=84.38ms p(95)=86.52ms 
   ✓ http_req_failed................: 0.00%   ✓ 0        ✗ 33 
     http_req_receiving.............: avg=63.75µs min=48.81µs  med=65.49µs max=87.01µs  p(90)=80.59µs p(95)=83.06µs 
     http_req_sending...............: avg=29.34µs min=12.43µs  med=23.88µs max=139.19µs p(90)=47.07µs p(95)=50.95µs 
     http_req_tls_handshaking.......: avg=0s      min=0s       med=0s      max=0s       p(90)=0s      p(95)=0s      
     http_req_waiting...............: avg=30.44ms min=452.87µs med=1.12ms  max=92.93ms  p(90)=84.28ms p(95)=86.42ms 
     http_reqs......................: 33      1.546974/s
     iteration_duration.............: avg=3.18s   min=2.01s    med=3.06s   max=4.09s    p(90)=4.08s   p(95)=4.09s   
     iterations.....................: 16      0.750048/s
   ✓ pizza_order_duration...........: avg=62.04ms min=7.27ms   med=65.89ms max=93.04ms  p(90)=86.79ms p(95)=89.36ms 
     vus............................: 1       min=1      max=3
     vus_max........................: 3       min=3      max=3
pizza orders: p(95) 89.4 ms over 16 iterations
exit code: 0
```

### the form-encoded body (05, `--http-debug=full`)
```
excludedTools=Knife&maxCaloriesPerSlice=900&mustBeVegetarian=true
```
