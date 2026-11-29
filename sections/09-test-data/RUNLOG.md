# RUNLOG: 09-test-data

Recorded on the build box (`k6 v2.4.0`, linux/amd64) on 2026-11-18, from `~/k6c/a4/sections/09-test-data/`.
Targets: the shared QuickPizza on `localhost:3333`, a throwaway Postgres on `18132` for lesson 9.8 (`./helpers/pg-start.sh`).
Output is real. Blank lines, the k6 banner and progress-bar lines are removed; long outputs keep the first console lines and the tail.

## 9.1 run 1 (default: local)

`final` $ `k6 run 01_env_vars_config.js`

```text
  █ THRESHOLDS 
    http_req_duration
    ✓ 'p(95)<800' p(95)=1.39ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 10      1.996072/s
    checks_succeeded...: 100.00% 10 out of 10
    checks_failed......: 0.00%   0 out of 10
    ✓ status is 200
    HTTP
    http_req_duration..............: avg=680.07µs min=303.75µs med=453.36µs max=1.48ms p(90)=1.3ms p(95)=1.39ms
      { expected_response:true }...: avg=680.07µs min=303.75µs med=453.36µs max=1.48ms p(90)=1.3ms p(95)=1.39ms
    http_req_failed................: 0.00%  0 out of 10
    http_reqs......................: 10     1.996072/s
    EXECUTION
    iteration_duration.............: avg=1s       min=1s       med=1s       max=1s     p(90)=1s    p(95)=1s    
    iterations.....................: 10     1.996072/s
    vus............................: 2      min=2       max=2
    vus_max........................: 2      min=2       max=2
    NETWORK
    data_received..................: 1.4 kB 276 B/s
    data_sent......................: 880 B  176 B/s
INFO "environment=local baseUrl=http://localhost:3333 vus=2 duration=5s p95<800ms"
exit code: 0
```

## 9.1 run 2 (-e TARGET_ENV=ci)

`final` $ `k6 run -e TARGET_ENV=ci 01_env_vars_config.js`

```text
  █ THRESHOLDS 
    http_req_duration
    ✓ 'p(95)<500' p(95)=1.33ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 100     9.974594/s
    checks_succeeded...: 100.00% 100 out of 100
    checks_failed......: 0.00%   0 out of 100
    ✓ status is 200
    HTTP
    http_req_duration..............: avg=607.38µs min=239.3µs  med=537.21µs max=2.15ms   p(90)=835.36µs p(95)=1.33ms  
      { expected_response:true }...: avg=607.38µs min=239.3µs  med=537.21µs max=2.15ms   p(90)=835.36µs p(95)=1.33ms  
    http_req_failed................: 0.00%  0 out of 100
    http_reqs......................: 100    9.974594/s
    EXECUTION
    iteration_duration.............: avg=501.21ms min=500.48ms med=501.12ms max=502.42ms p(90)=501.82ms p(95)=502.26ms
    iterations.....................: 100    9.974594/s
    vus............................: 5      min=5        max=5
    vus_max........................: 5      min=5        max=5
    NETWORK
    data_received..................: 14 kB  1.3 kB/s
    data_sent......................: 8.5 kB 848 B/s
INFO "environment=ci baseUrl=http://localhost:3333 vus=5 duration=10s p95<500ms"
exit code: 0
```

## 9.1 run 3 (.env file through the wrapper)

`final` $ `./run-env.sh ci 01_env_vars_config.js`

```text
loading env/ci.env.example
  █ THRESHOLDS 
    http_req_duration
    ✓ 'p(95)<500' p(95)=1.38ms
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 100     9.968851/s
    checks_succeeded...: 100.00% 100 out of 100
    checks_failed......: 0.00%   0 out of 100
    ✓ status is 200
    HTTP
    http_req_duration..............: avg=637.75µs min=275.53µs med=519.62µs max=2ms      p(90)=977.97µs p(95)=1.38ms  
      { expected_response:true }...: avg=637.75µs min=275.53µs med=519.62µs max=2ms      p(90)=977.97µs p(95)=1.38ms  
    http_req_failed................: 0.00%  0 out of 100
    http_reqs......................: 100    9.968851/s
    EXECUTION
    iteration_duration.............: avg=501.51ms min=500.51ms med=501.53ms max=502.97ms p(90)=502.24ms p(95)=502.56ms
    iterations.....................: 100    9.968851/s
    vus............................: 5      min=5        max=5
    vus_max........................: 5      min=5        max=5
    NETWORK
    data_received..................: 14 kB  1.3 kB/s
    data_sent......................: 8.5 kB 847 B/s
INFO "environment=ci baseUrl=http://localhost:3333 vus=5 duration=10s p95<500ms"
exit code: 0
```

## 9.1 run 4 (one value overridden)

`final` $ `k6 run -e TARGET_ENV=ci -e VUS=1 -e DURATION=3s 01_env_vars_config.js`

```text
  █ THRESHOLDS 
    http_req_duration
    ✓ 'p(95)<500' p(95)=727.73µs
    http_req_failed
    ✓ 'rate<0.01' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 6       1.994207/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ status is 200
    HTTP
    http_req_duration..............: avg=561.25µs min=443.89µs med=514.63µs max=762.98µs p(90)=692.48µs p(95)=727.73µs
      { expected_response:true }...: avg=561.25µs min=443.89µs med=514.63µs max=762.98µs p(90)=692.48µs p(95)=727.73µs
    http_req_failed................: 0.00% 0 out of 6
    http_reqs......................: 6     1.994207/s
    EXECUTION
    iteration_duration.............: avg=501.33ms min=500.7ms  med=501.41ms max=501.75ms p(90)=501.71ms p(95)=501.73ms
    iterations.....................: 6     1.994207/s
    vus............................: 1     min=1      max=1
    vus_max........................: 1     min=1      max=1
    NETWORK
    data_received..................: 810 B 269 B/s
    data_sent......................: 510 B 170 B/s
INFO "environment=ci baseUrl=http://localhost:3333 vus=1 duration=3s p95<500ms"
exit code: 0
```

## 9.1 run 5 (unknown environment, exit 107)

`final` $ `k6 run -e TARGET_ENV=prod 01_env_vars_config.js`

```text
ERRO "Error: TARGET_ENV=\"prod\" is not one of: local, ci, staging\n\tat file:///home/ubuntu/k6c/a4/sections/09-test-data/final/01_env_vars_config.js:26:9(47)\n" hint="script exception" source=stacktrace
exit code: 107
```

## 9.2

`final` $ `k6 run 02_random_helpers.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 18      55.593378/s
    checks_succeeded...: 100.00% 18 out of 18
    checks_failed......: 0.00%   0 out of 18
    ✓ unique user registered (201)
    ✓ pizza ordered (200)
    ✓ stars between 1 and 5
    HTTP
    http_req_duration..............: avg=69.81ms  min=37.99ms  med=70.45ms  max=106.05ms p(90)=89.88ms  p(95)=98.07ms 
      { expected_response:true }...: avg=69.81ms  min=37.99ms  med=70.45ms  max=106.05ms p(90)=89.88ms  p(95)=98.07ms 
    http_req_failed................: 0.00%  0 out of 12
    http_reqs......................: 12     37.062252/s
    EXECUTION
    iteration_duration.............: avg=140.47ms min=107.98ms med=139.78ms max=177.08ms p(90)=169.57ms p(95)=173.32ms
    iterations.....................: 6      18.531126/s
    NETWORK
    data_received..................: 5.7 kB 18 kB/s
    data_sent......................: 2.5 kB 7.7 kB/s
INFO "string=okopahdf digits=577695 int=1 uuid=32af7843-36e9-4f2b-a26e-eb357fca8b66"
INFO "string=qxdfuzcg digits=864314 int=5 uuid=0843c64a-bc76-4b9c-8a4b-de0b543ffe89"
INFO "string=qoqjzdxz digits=919682 int=2 uuid=c9db73be-4fdd-4481-9563-e5f013192ba3"
INFO "VU 3 iter 0: user=u3i0_lmwycxlysb order={\"mustBeVegetarian\":false,\"excludedTools\":[\"Knife\"]} stars=5"
INFO "string=cwlmwpuz digits=884276 int=1 uuid=6d481fac-35ea-4317-a975-20eb930cf894"
INFO "VU 1 iter 0: user=u1i0_brueikkyzg order={\"mustBeVegetarian\":false,\"excludedTools\":[\"Knife\"]} stars=4"
INFO "string=wnhpbcdv digits=626412 int=5 uuid=dfc9f2a8-0748-4d3c-9c44-2793efec0b6a"
INFO "VU 2 iter 0: user=u2i0_zfnkewwzmy order={\"mustBeVegetarian\":true,\"excludedTools\":[\"Scissors\"]} stars=5"
INFO "string=sudlglon digits=753140 int=5 uuid=bebc8e26-a83b-4fbb-910c-43205707448f"
INFO "VU 1 iter 1: user=u1i1_jidvowuzax order={\"mustBeVegetarian\":false,\"excludedTools\":[\"Scissors\"]} stars=3"
INFO "VU 3 iter 1: user=u3i1_yfyrgisaoe order={\"mustBeVegetarian\":true,\"excludedTools\":[\"Scissors\"]} stars=2"
INFO "VU 2 iter 1: user=u2i1_swabpnryzg order={\"mustBeVegetarian\":true,\"excludedTools\":[\"Knife\"]} stars=5"
exit code: 0
```

## 9.3 data file

`final` $ `k6 run -e ROWS=100000 make_big_users_json.js`

```text
wrote data/big-users.json: 100000 users, 14.2 MB
exit code: 0
```

## 9.3 plain JSON.parse(open()) in every VU, 20 VUs

`final` $ `/usr/bin/time -v k6 run -e MODE=plain 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident|users loaded|iterations\."`

```text
INFO "mode=plain: 100000 users loaded, VU 1 picked bulk_user_007920 from Lisbon"
    iterations...........: 200 19.985469/s
	Maximum resident set size (kbytes): 3472256
exit code: 0
```

## 9.3 SharedArray, 20 VUs

`final` $ `/usr/bin/time -v k6 run -e MODE=shared 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident|users loaded|cannot modify|private copy|iterations\."`

```text
INFO "mode=shared: 100000 users loaded, VU 1 picked bulk_user_007920 from Lisbon"
INFO "cannot modify shared data: Cannot assign to read only property 'city'"
INFO "a private copy is fine: bulk_user_007920 now in Changed, shared row still Austin"
    iterations...........: 200 19.982/s
	Maximum resident set size (kbytes): 292800
exit code: 0
```

## 9.3 one VU, plain (baseline)

`final` $ `/usr/bin/time -v k6 run -e VUS=1 -e MODE=plain 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident"`

```text
	Maximum resident set size (kbytes): 342292
exit code: 0
```

## 9.4

`final` $ `k6 run 04_csv_papaparse.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 92      7.95588/s
    checks_succeeded...: 100.00% 92 out of 92
    checks_failed......: 0.00%   0 out of 92
    ✓ CSV user can log in
    ✓ rated with the stars from the CSV
    HTTP
    http_req_duration..............: avg=58.25ms min=2.5ms med=68.3ms max=204.96ms p(90)=124.16ms p(95)=143.32ms
      { expected_response:true }...: avg=58.25ms min=2.5ms med=68.3ms max=204.96ms p(90)=124.16ms p(95)=143.32ms
    http_req_failed................: 0.00% 0 out of 102
    http_reqs......................: 102   8.82065/s
    EXECUTION
    iteration_duration.............: avg=1.11s   min=1.07s med=1.1s   max=1.21s    p(90)=1.15s    p(95)=1.18s   
    iterations.....................: 46    3.97794/s
    vus............................: 1     min=1        max=5
    vus_max........................: 5     min=5        max=5
    NETWORK
    data_received..................: 16 kB 1.4 kB/s
    data_sent......................: 20 kB 1.7 kB/s
INFO "loaded 10 users, last row password: \"Jo, the second\""
exit code: 0
```

## 9.5

`final` $ `k6 run 05_unique_data_per_vu.js`

```text
  █ TOTAL RESULTS 
    EXECUTION
    iteration_duration...: avg=500.76ms min=200.14ms med=201.04ms max=1s p(90)=1s p(95)=1s
    iterations...........: 32  6.394376/s
    vus..................: 4   min=0      max=4
    vus_max..............: 8   min=8      max=8
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
INFO "sticky: VU 1 iteration 0 -> seat_00"
INFO "sticky: VU 5 iteration 0 -> seat_04"
INFO "sticky: VU 3 iteration 0 -> seat_02"
INFO "sticky: VU 4 iteration 0 -> seat_03"
INFO "sticky: VU 1 iteration 1 -> seat_00"
INFO "sticky: VU 4 iteration 1 -> seat_03"
INFO "sticky: VU 5 iteration 1 -> seat_04"
INFO "sticky: VU 3 iteration 1 -> seat_02"
INFO "sticky: VU 1 iteration 2 -> seat_00"
INFO "sticky: VU 3 iteration 2 -> seat_02"
INFO "sticky: VU 4 iteration 2 -> seat_03"
INFO "sticky: VU 5 iteration 2 -> seat_04"
INFO "once: row 0 (seat_00) taken by VU 2"
INFO "once: row 2 (seat_02) taken by VU 7"
INFO "once: row 1 (seat_01) taken by VU 6"
INFO "once: row 3 (seat_03) taken by VU 8"
INFO "once: row 7 (seat_07) taken by VU 2"
INFO "once: row 4 (seat_04) taken by VU 8"
INFO "once: row 5 (seat_05) taken by VU 7"
INFO "once: row 6 (seat_06) taken by VU 6"
INFO "once: row 8 (seat_08) taken by VU 6"
INFO "once: row 10 (seat_10) taken by VU 2"
INFO "once: row 11 (seat_11) taken by VU 7"
INFO "once: row 9 (seat_09) taken by VU 8"
INFO "once: row 12 (seat_12) taken by VU 6"
INFO "once: row 14 (seat_14) taken by VU 2"
INFO "once: row 13 (seat_13) taken by VU 8"
INFO "once: row 15 (seat_15) taken by VU 7"
INFO "once: row 18 (seat_18) taken by VU 6"
INFO "once: row 16 (seat_16) taken by VU 7"
INFO "once: row 17 (seat_17) taken by VU 8"
INFO "once: row 19 (seat_19) taken by VU 2"
exit code: 0
```

## 9.5 uniqueness count

`final` $ `k6 run 05_unique_data_per_vu.js 2>&1 | grep -o 'once: row [0-9]*' | sort | uniq -c | sort -rn | awk '{c[$1]++} END {for (k in c) print c[k] " rows were used " k " time(s)"}'`

```text
20 rows were used 1 time(s)
exit code: 0
```

## 9.6

`final` $ `k6 run 06_setup_teardown_data.js`

```text
  █ THRESHOLDS 
    http_req_duration{stage:test}
    ✓ 'p(95)<500' p(95)=6.41ms
  █ TOTAL RESULTS 
    checks_total.......: 50      4.666721/s
    checks_succeeded...: 100.00% 50 out of 50
    checks_failed......: 0.00%   0 out of 50
    ✓ rating created (201)
    HTTP
    http_req_duration..............: avg=12.08ms min=553.78µs med=3.32ms max=67.09ms p(90)=64.25ms p(95)=66.27ms
      { expected_response:true }...: avg=12.08ms min=553.78µs med=3.32ms max=67.09ms p(90)=64.25ms p(95)=66.27ms
      { stage:test }...............: avg=3.68ms  min=1.88ms   med=3.32ms max=7.42ms  p(90)=5.53ms  p(95)=6.41ms 
    http_req_failed................: 0.00% 0 out of 70
    http_reqs......................: 70    6.533409/s
    EXECUTION
    iteration_duration.............: avg=1s      min=1s       med=1s     max=1s      p(90)=1s      p(95)=1s     
    iterations.....................: 50    4.666721/s
    vus............................: 5     min=5       max=5
    vus_max........................: 5     min=5       max=5
    NETWORK
    data_received..................: 13 kB 1.2 kB/s
    data_sent......................: 13 kB 1.2 kB/s
INFO "setup created 5 users for run 1795029064508"
INFO "teardown removed 50 ratings created by run 1795029064508"
exit code: 0
```

## 9.7 run 1 (file secret source)

`final` $ `k6 run --secret-source=file=secrets/local.secrets 07_secrets.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 4       29.847588/s
    checks_succeeded...: 100.00% 4 out of 4
    checks_failed......: 0.00%   0 out of 4
    ✓ registered with the secret password
    ✓ logged in with the secret password
    ✓ server received the real key
    ✓ secret is not empty
    HTTP
    http_req_duration..............: avg=44.16ms  min=344.57µs med=64.92ms  max=67.21ms  p(90)=66.75ms  p(95)=66.98ms 
      { expected_response:true }...: avg=44.16ms  min=344.57µs med=64.92ms  max=67.21ms  p(90)=66.75ms  p(95)=66.98ms 
    http_req_failed................: 0.00% 0 out of 3
    http_reqs......................: 3     22.385691/s
    EXECUTION
    iteration_duration.............: avg=133.83ms min=133.83ms med=133.83ms max=133.83ms p(90)=133.83ms p(95)=133.83ms
    iterations.....................: 1     7.461897/s
    NETWORK
    data_received..................: 550 B 4.1 kB/s
    data_sent......................: 530 B 4.0 kB/s
INFO "the password is: ***SECRET_REDACTED***"
INFO "inside JSON: {\"password\":\"***SECRET_REDACTED***\"}, real length: 22"
INFO "server echoed: {\"headers\":{\"Host\":\"localhost:3333\",\"User-Agent\":\"Grafana k6/2.4.0\",\"X-Api-Key\":\"***SECRET_REDACTED***\"}}"
exit code: 0
```

## 9.7 run 2 (mock secret source)

`final` $ `k6 run --secret-source=mock=qp_password=Typed-On-The-Cli-1,api_key=abc 07_secrets.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 4       28.626884/s
    checks_succeeded...: 100.00% 4 out of 4
    checks_failed......: 0.00%   0 out of 4
    ✓ registered with the secret password
    ✓ logged in with the secret password
    ✓ server received the real key
    ✓ secret is not empty
    HTTP
    http_req_duration..............: avg=46.09ms min=396.92µs med=67.93ms max=69.95ms p(90)=69.55ms p(95)=69.75ms
      { expected_response:true }...: avg=46.09ms min=396.92µs med=67.93ms max=69.95ms p(90)=69.55ms p(95)=69.75ms
    http_req_failed................: 0.00% 0 out of 3
    http_reqs......................: 3     21.470163/s
    EXECUTION
    iteration_duration.............: avg=139.6ms min=139.6ms  med=139.6ms max=139.6ms p(90)=139.6ms p(95)=139.6ms
    iterations.....................: 1     7.156721/s
    NETWORK
    data_received..................: 534 B 3.8 kB/s
    data_sent......................: 507 B 3.6 kB/s
INFO "the password is: ***SECRET_REDACTED***"
INFO "inside JSON: {\"password\":\"***SECRET_REDACTED***\"}, real length: 18"
INFO "server echoed: {\"headers\":{\"Host\":\"localhost:3333\",\"User-Agent\":\"Grafana k6/2.4.0\",\"X-Api-Key\":\"***SECRET_REDACTED***\"}}"
exit code: 0
```

## 9.7 run 3 (no source: aborts, exit 108)

`final` $ `k6 run 07_secrets.js`

```text
  █ TOTAL RESULTS 
    EXECUTION
    iteration_duration...: avg=198.08µs min=198.08µs med=198.08µs max=198.08µs p(90)=198.08µs p(95)=198.08µs
    iterations...........: 1   2244.70922/s
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
ERRO "test aborted: secret \"qp_password\" is not available: no secret sources are configured at requireSecret (file:///home/ubuntu/k6c/a4/sections/09-test-data/final/07_secrets.js:38:20(24))"
exit code: 108
```

## 9.7 run 4 (redaction in --http-debug=full)

`final` $ `k6 run --http-debug=full --secret-source=file=secrets/local.secrets 07_secrets.js 2>&1 | grep -o -E "password[^,}]{0,40}|X-Api-Key[^,}n]{0,40}" | sort | uniq -c`

```text
      1 X-Api-Key: ***SECRET_REDACTED***\
      2 X-Api-Key\":\"***SECRET_REDACTED***\"
      2 password
      1 password is: ***SECRET_REDACTED***" source=conso
      3 password\":\"***SECRET_REDACTED***\"
exit code: 0
```

## 9.7 extra (env var leaks)

`final` $ `k6 run --http-debug -e QP_PASSWORD=Local-Only-Pizza-Pw-42 07b_env_var_leak.js 2>&1 | grep -o -E "password is: [^\"]*|X-Api-Key: [^\\\\]*"`

```text
password is: Local-Only-Pizza-Pw-42
X-Api-Key: Local-Only-Pizza-Pw-42
exit code: 0
```

## 9.7 extra (same with --http-debug-redact)

`final` $ `k6 run --http-debug --http-debug-redact -e QP_PASSWORD=Local-Only-Pizza-Pw-42 07b_env_var_leak.js 2>&1 | grep -o -E "password is: [^\"]*|X-Api-Key: [^\\\\]*"`

```text
password is: Local-Only-Pizza-Pw-42
X-Api-Key: ***REDACTED***
exit code: 0
```

## 9.8 run 1 (1,000 customers / 20,000 orders)

`final` $ `k6 run -e CUSTOMERS=1000 08_seed_database.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 490     48.635359/s
    checks_succeeded...: 100.00% 490 out of 490
    checks_failed......: 0.00%   0 out of 490
    ✓ query returned at most 10 rows
    CUSTOM
    order_lookup_ms......: avg=1.791837 min=1       med=2        max=8        p(90)=2        p(95)=3       
    EXECUTION
    iteration_duration...: avg=102.41ms min=101.2ms med=102.27ms max=108.63ms p(90)=102.88ms p(95)=103.98ms
    iterations...........: 490 48.635359/s
    vus..................: 5   min=5       max=5
    vus_max..............: 5   min=5       max=5
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
INFO "Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/sql;k6/x/sql/driver/postgres"
INFO "Using cached k6 binary" artifact_id=41baffa30e78d2ad913b546fead6a004e99ab066 deps="map[k6:v2.4.0 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.cache/k6/builds/41baffa30e78d2ad913b546fead6a004e99ab066/k
INFO "seed ready: 1000 customers, 20000 orders, index=false, took 25 ms"
exit code: 0
```

## 9.8 run 2 (100,000 customers / 2,000,000 orders, no index)

`final` $ `k6 run -e CUSTOMERS=100000 08_seed_database.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 265     16.122439/s
    checks_succeeded...: 100.00% 265 out of 265
    checks_failed......: 0.00%   0 out of 265
    ✓ query returned at most 10 rows
    CUSTOM
    order_lookup_ms......: avg=89.260377 min=57       med=84       max=213      p(90)=118.6    p(95)=133    
    EXECUTION
    iteration_duration...: avg=189.97ms  min=157.52ms med=184.41ms max=314.09ms p(90)=219.26ms p(95)=233.7ms
    iterations...........: 265 16.122439/s
    vus..................: 5   min=0       max=5
    vus_max..............: 5   min=5       max=5
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
INFO "Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/sql;k6/x/sql/driver/postgres"
INFO "Using cached k6 binary" artifact_id=41baffa30e78d2ad913b546fead6a004e99ab066 deps="map[k6:v2.4.0 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.cache/k6/builds/41baffa30e78d2ad913b546fead6a004e99ab066/k
INFO "seed ready: 100000 customers, 2000000 orders, index=false, took 6292 ms"
exit code: 0
```

## 9.8 run 3 (same volume, index on)

`final` $ `k6 run -e CUSTOMERS=100000 -e INDEX=on 08_seed_database.js`

```text
  █ TOTAL RESULTS 
    checks_total.......: 486     42.442605/s
    checks_succeeded...: 100.00% 486 out of 486
    checks_failed......: 0.00%   0 out of 486
    ✓ query returned at most 10 rows
    CUSTOM
    order_lookup_ms......: avg=2.368313 min=0        med=1        max=22      p(90)=4       p(95)=7       
    EXECUTION
    iteration_duration...: avg=102.99ms min=100.58ms med=102.15ms max=122.6ms p(90)=104.3ms p(95)=107.89ms
    iterations...........: 486 42.442605/s
    vus..................: 5   min=0       max=5
    vus_max..............: 5   min=5       max=5
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
INFO "Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/sql;k6/x/sql/driver/postgres"
INFO "Using cached k6 binary" artifact_id=41baffa30e78d2ad913b546fead6a004e99ab066 deps="map[k6:v2.4.0 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.cache/k6/builds/41baffa30e78d2ad913b546fead6a004e99ab066/k
INFO "seed ready: 100000 customers, 2000000 orders, index=true, took 1324 ms"
exit code: 0
```

## 9.8 seed.sql with psql

`.` $ `docker exec -i a4-seed-pg psql -U postgres -d shop -v customers=1000 < helpers/seed.sql`

```text
CREATE TABLE
CREATE TABLE
TRUNCATE TABLE
INSERT 0 1000
INSERT 0 20000
ANALYZE
ANALYZE
 customers | orders 
-----------+--------
      1000 |  20000
(1 row)
NOTICE:  relation "customers" already exists, skipping
NOTICE:  relation "orders" already exists, skipping
exit code: 0
```

## Assignment 9.1 generate the CSV

`assignments/01-thousand-unique-users` $ `k6 run make_users_csv.js && wc -l users-1000.csv && cut -d, -f1 users-1000.csv | sort -u | wc -l`

```text
wrote users-1000.csv: 1000 users, run id mwmhzlk4
1001 users-1000.csv
1001
exit code: 0
```

## Assignment 9.1 solution

`assignments/01-thousand-unique-users` $ `k6 run solution.js`

```text
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    http_req_failed
    ✓ 'rate==0' rate=0.00%
    users_registered
    ✓ 'count==1000' count=1000
  █ TOTAL RESULTS 
    checks_total.......: 2000    81.410755/s
    checks_succeeded...: 100.00% 2000 out of 2000
    checks_failed......: 0.00%   0 out of 2000
    ✓ registered (201)
    ✓ logged in (200)
    CUSTOM
    users_registered...............: 1000   40.705378/s
    HTTP
    http_req_duration..............: avg=244.87ms min=71.36ms  med=204.76ms max=1.24s p(90)=448.24ms p(95)=551.27ms
      { expected_response:true }...: avg=244.87ms min=71.36ms  med=204.76ms max=1.24s p(90)=448.24ms p(95)=551.27ms
    http_req_failed................: 0.00%  0 out of 2000
    http_reqs......................: 2000   81.410755/s
    EXECUTION
    iteration_duration.............: avg=490.16ms min=154.89ms med=421.1ms  max=1.76s p(90)=830.39ms p(95)=1s      
    iterations.....................: 1000   40.705378/s
    vus............................: 20     min=20        max=20
    vus_max........................: 20     min=20        max=20
    NETWORK
    data_received..................: 322 kB 13 kB/s
    data_sent......................: 404 kB 16 kB/s
exit code: 0
```

## Assignment 9.1 second run with the same file (fails, exit 99)

`assignments/01-thousand-unique-users` $ `k6 run solution.js 2>&1 | grep -v "already taken"`

```text
  █ THRESHOLDS 
    checks
    ✗ 'rate==1' rate=50.00%
    http_req_failed
    ✗ 'rate==0' rate=50.00%
    users_registered
    ✗ 'count==1000' count=0
  █ TOTAL RESULTS 
    checks_total.......: 2000   180.391454/s
    checks_succeeded...: 50.00% 1000 out of 2000
    checks_failed......: 50.00% 1000 out of 2000
    ✗ registered (201)
      ↳  0% — ✓ 0 / ✗ 1000
    ✓ logged in (200)
    CUSTOM
    users_registered...............: 0      0/s
    HTTP
    http_req_duration..............: avg=109.87ms min=68.1ms   med=103.89ms max=286.9ms  p(90)=145.12ms p(95)=162.58ms
      { expected_response:true }...: avg=112.23ms min=68.1ms   med=105.86ms max=286.9ms  p(90)=151.04ms p(95)=169.64ms
    http_req_failed................: 50.00% 1000 out of 2000
    http_reqs......................: 2000   180.391454/s
    EXECUTION
    iteration_duration.............: avg=220.15ms min=149.53ms med=211.54ms max=442.03ms p(90)=272.86ms p(95)=295.13ms
    iterations.....................: 1000   90.195727/s
    vus............................: 11     min=11           max=20
    vus_max........................: 20     min=20           max=20
    NETWORK
    data_received..................: 317 kB 29 kB/s
    data_sent......................: 404 kB 36 kB/s
ERRO "thresholds on metrics 'checks, http_req_failed, users_registered' have been crossed"
exit code: 0
```


## Lane 5 rehearsal on the lane-5 box (m7i.2xlarge, k6 v2.4.0, 2026-11-19)

```text
$ /usr/bin/time -v k6 run -e MODE=plain 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident|users loaded"
time="2026-11-19T00:09:57Z" level=info msg="mode=plain: 100000 users loaded, VU 1 picked bulk_user_007920 from Lisbon" source=console
	Maximum resident set size (kbytes): 3232744
exit code: 0
```

```text
$ /usr/bin/time -v k6 run -e MODE=shared 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident|users loaded|cannot modify|private copy"
time="2026-11-19T00:10:09Z" level=info msg="mode=shared: 100000 users loaded, VU 1 picked bulk_user_007920 from Lisbon" source=console
time="2026-11-19T00:10:09Z" level=info msg="cannot modify shared data: Cannot assign to read only property 'city'" source=console
time="2026-11-19T00:10:09Z" level=info msg="a private copy is fine: bulk_user_007920 now in Changed, shared row still Austin" source=console
	Maximum resident set size (kbytes): 283360
exit code: 0
```

```text
$ /usr/bin/time -v k6 run -e VUS=1 -e MODE=plain 03_sharedarray_json.js 2>&1 | grep -E "Maximum resident"
	Maximum resident set size (kbytes): 331068
exit code: 0
```

```text
$ k6 run 05_unique_data_per_vu.js
time="2026-11-19T00:10:42Z" level=info msg="sticky: VU 8 iteration 0 -> seat_07" source=console
time="2026-11-19T00:10:42Z" level=info msg="sticky: VU 2 iteration 0 -> seat_01" source=console
time="2026-11-19T00:10:42Z" level=info msg="sticky: VU 7 iteration 0 -> seat_06" source=console
time="2026-11-19T00:10:42Z" level=info msg="sticky: VU 4 iteration 0 -> seat_03" source=console
time="2026-11-19T00:10:43Z" level=info msg="sticky: VU 4 iteration 1 -> seat_03" source=console
time="2026-11-19T00:10:43Z" level=info msg="sticky: VU 7 iteration 1 -> seat_06" source=console
time="2026-11-19T00:10:43Z" level=info msg="sticky: VU 2 iteration 1 -> seat_01" source=console
time="2026-11-19T00:10:43Z" level=info msg="sticky: VU 8 iteration 1 -> seat_07" source=console
time="2026-11-19T00:10:44Z" level=info msg="sticky: VU 2 iteration 2 -> seat_01" source=console
time="2026-11-19T00:10:44Z" level=info msg="sticky: VU 8 iteration 2 -> seat_07" source=console
time="2026-11-19T00:10:44Z" level=info msg="sticky: VU 7 iteration 2 -> seat_06" source=console
time="2026-11-19T00:10:44Z" level=info msg="sticky: VU 4 iteration 2 -> seat_03" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 0 (seat_00) taken by VU 1" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 3 (seat_03) taken by VU 6" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 1 (seat_01) taken by VU 3" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 2 (seat_02) taken by VU 5" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 4 (seat_04) taken by VU 5" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 7 (seat_07) taken by VU 1" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 5 (seat_05) taken by VU 3" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 6 (seat_06) taken by VU 6" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 8 (seat_08) taken by VU 6" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 10 (seat_10) taken by VU 3" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 9 (seat_09) taken by VU 5" source=console
time="2026-11-19T00:10:46Z" level=info msg="once: row 11 (seat_11) taken by VU 1" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 12 (seat_12) taken by VU 5" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 14 (seat_14) taken by VU 6" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 13 (seat_13) taken by VU 1" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 15 (seat_15) taken by VU 3" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 16 (seat_16) taken by VU 3" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 18 (seat_18) taken by VU 1" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 17 (seat_17) taken by VU 6" source=console
time="2026-11-19T00:10:47Z" level=info msg="once: row 19 (seat_19) taken by VU 5" source=console
  █ TOTAL RESULTS 
    EXECUTION
    iteration_duration...: avg=500.84ms min=200.65ms med=201.19ms max=1s p(90)=1s p(95)=1s
    iterations...........: 32  6.393108/s
    vus..................: 4   min=0      max=4
    vus_max..............: 8   min=8      max=8
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
exit code: 0
```

```text
$ k6 run -e CUSTOMERS=1000 08_seed_database.js
time="2026-11-19T00:11:00Z" level=info msg="Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/sql;k6/x/sql/driver/postgres"
time="2026-11-19T00:11:00Z" level=info msg="Using cached k6 binary" artifact_id=41baffa30e78d2ad913b546fead6a004e99ab066 deps="map[k6:v2.4.0 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.cache/k6/builds/41baffa30e78d2ad913b546fead6a004e99ab066/k6
time="2026-11-19T00:11:00Z" level=info msg="seed ready: 1000 customers, 20000 orders, index=false, took 79 ms" source=console
  █ TOTAL RESULTS 
    checks_total.......: 490     48.392714/s
    checks_succeeded...: 100.00% 490 out of 490
    checks_failed......: 0.00%   0 out of 490
    ✓ query returned at most 10 rows
    CUSTOM
    order_lookup_ms......: avg=1.736735 min=1        med=2        max=7        p(90)=2        p(95)=2    
    EXECUTION
    iteration_duration...: avg=102.25ms min=101.17ms med=102.17ms max=107.78ms p(90)=102.85ms p(95)=103ms
    iterations...........: 490 48.392714/s
    vus..................: 5   min=5       max=5
    vus_max..............: 5   min=5       max=5
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
exit code: 0
```

```text
$ k6 run -e CUSTOMERS=100000 08_seed_database.js
time="2026-11-19T00:11:10Z" level=info msg="Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/sql;k6/x/sql/driver/postgres"
time="2026-11-19T00:11:10Z" level=info msg="Using cached k6 binary" artifact_id=41baffa30e78d2ad913b546fead6a004e99ab066 deps="map[k6:v2.4.0 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.cache/k6/builds/41baffa30e78d2ad913b546fead6a004e99ab066/k6
time="2026-11-19T00:11:15Z" level=info msg="seed ready: 100000 customers, 2000000 orders, index=false, took 4903 ms" source=console
  █ TOTAL RESULTS 
    checks_total.......: 341     22.668042/s
    checks_succeeded...: 100.00% 341 out of 341
    checks_failed......: 0.00%   0 out of 341
    ✓ query returned at most 10 rows
    CUSTOM
    order_lookup_ms......: avg=47.252199 min=35      med=46       max=133      p(90)=54       p(95)=56      
    EXECUTION
    iteration_duration...: avg=147.87ms  min=135.3ms med=146.43ms max=232.59ms p(90)=154.71ms p(95)=156.95ms
    iterations...........: 341 22.668042/s
    vus..................: 2   min=0       max=5
    vus_max..............: 5   min=5       max=5
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
exit code: 0
```

```text
$ k6 run -e CUSTOMERS=100000 -e INDEX=on 08_seed_database.js
time="2026-11-19T00:11:26Z" level=info msg="Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/sql;k6/x/sql/driver/postgres"
time="2026-11-19T00:11:26Z" level=info msg="Using cached k6 binary" artifact_id=41baffa30e78d2ad913b546fead6a004e99ab066 deps="map[k6:v2.4.0 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.cache/k6/builds/41baffa30e78d2ad913b546fead6a004e99ab066/k6
time="2026-11-19T00:11:27Z" level=info msg="seed ready: 100000 customers, 2000000 orders, index=true, took 825 ms" source=console
  █ TOTAL RESULTS 
    checks_total.......: 495     45.330883/s
    checks_succeeded...: 100.00% 495 out of 495
    checks_failed......: 0.00%   0 out of 495
    ✓ query returned at most 10 rows
    CUSTOM
    order_lookup_ms......: avg=0.757576 min=0       med=1        max=7       p(90)=1        p(95)=1       
    EXECUTION
    iteration_duration...: avg=101.52ms min=100.5ms med=101.49ms max=106.7ms p(90)=101.92ms p(95)=102.05ms
    iterations...........: 495 45.330883/s
    vus..................: 5   min=5       max=5
    vus_max..............: 5   min=5       max=5
    NETWORK
    data_received........: 0 B 0 B/s
    data_sent............: 0 B 0 B/s
exit code: 0
k6course-seed-pg removed
```
