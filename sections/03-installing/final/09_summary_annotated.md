# The end-of-test summary, line by line

Real output of `k6 run 09_reading_summary.js` on the build box (k6 v2.4.0, 2026-11-18). The script sends one
good request and one request that gets a `401` on purpose, so the summary shows both a pass and a failure.

## Before the test: the header

```
     execution: local
        script: 09_reading_summary.js
        output: -
     scenarios: (100.00%) 1 scenario, 5 max VUs, 40s max duration (incl. graceful stop):
              * default: 5 looping VUs for 10s (gracefulStop: 30s)
```

| Line | Meaning |
|---|---|
| `execution: local` | The load comes from this machine. |
| `output: -` | Metrics are not sent anywhere; only the summary is printed. |
| `5 max VUs, 40s max duration` | 10 s of test plus up to 30 s for running iterations to finish (`gracefulStop`). The test took 10 s; 40 s is the worst case. |
| `default: 5 looping VUs for 10s` | Options with `vus` and `duration` become one scenario called `default`. |

## After the test: the summary

```
  █ THRESHOLDS

    http_req_duration
    ✓ 'p(95)<500' p(95)=5.01ms
```

Read this block first. Each rule from `options.thresholds` with a tick or a cross and the measured value.
A cross here makes k6 exit with code 99. The block is missing when the script has no thresholds.

```
  █ TOTAL RESULTS

    checks_total.......: 100    9.961789/s
    checks_succeeded...: 50.00% 50 out of 100
    checks_failed......: 50.00% 50 out of 100

    ✓ quotes: status 200
    ✗ doughs: status 200
      ↳  0% — ✓ 0 / ✗ 50
```

| Line | Meaning |
|---|---|
| `checks_total` | How many checks ran: 50 iterations x 2 checks. |
| `checks_succeeded`, `checks_failed` | The share that passed and failed. |
| `✓ quotes: status 200` | This named check passed every time. |
| `✗ doughs: status 200` `0% — ✓ 0 / ✗ 50` | This one failed all 50 times (the request has no token). |

Half of the checks failed and the thresholds block is still green: the only threshold is on response time.
Failed checks do not fail a test on their own (the checks lessons explain why).

```
    HTTP
    http_req_duration..............: avg=1.52ms min=289.15µs med=1.1ms  max=6.72ms p(90)=2.91ms p(95)=5.01ms
      { expected_response:true }...: avg=2.18ms min=504µs    med=1.69ms max=6.72ms p(90)=5.01ms p(95)=5.86ms
    http_req_failed................: 50.00% 50 out of 100
    http_reqs......................: 100    9.961789/s
```

| Line | Meaning |
|---|---|
| `http_req_duration` | Time from sending a request to receiving the whole reply. Six statistics: average, minimum, median, maximum, 90th and 95th percentile. Read the percentiles. |
| `{ expected_response:true }` | The same metric for successful requests only (status 200 to 399). Here the failed requests are the fast ones (a `401` is cheap), so the "all requests" line looks better than the "successful" line. This is the reason the second line exists. |
| `http_req_failed` | Share of requests with a status of 400 or above, or no reply at all. 50 % here, by design. |
| `http_reqs` | Total requests and requests per second. 5 users x 2 requests per second each = 10 per second. |

```
    EXECUTION
    iteration_duration.............: avg=1s     min=1s       med=1s     max=1s     p(90)=1s     p(95)=1s
    iterations.....................: 50     4.980895/s
    vus............................: 5      min=5         max=5
    vus_max........................: 5      min=5         max=5
```

| Line | Meaning |
|---|---|
| `iteration_duration` | Time for one full run of the default function, **including** `sleep`. 1 s here because of `sleep(1)`. |
| `iterations` | How many times the default function completed: 5 users x 10 s / 1 s = 50. |
| `vus` | Active virtual users (the last value, with the minimum and maximum seen). |
| `vus_max` | The most VUs the test was allowed to use. |

```
    NETWORK
    data_received..................: 39 kB  3.9 kB/s
    data_sent......................: 8.0 kB 797 B/s
```

Bytes in and out. Useful as a sanity check: if `data_received` is tiny, the application may be sending error
pages instead of real content.

## `--summary-mode full`

`k6 run --summary-mode full 09_reading_summary.js` adds the parts of one request to the HTTP block:

```
    http_req_blocked...............: avg=13.91µs min=879ns    med=2.31µs  max=467.47µs p(90)=6.44µs  p(95)=28.63µs
    http_req_connecting............: avg=6.8µs   min=0s       med=0s      max=247.08µs p(90)=0s      p(95)=4.25µs
    http_req_receiving.............: avg=62.65µs min=7.47µs   med=26.87µs max=2.31ms   p(90)=64.68µs p(95)=142.95µs
    http_req_sending...............: avg=20.63µs min=2.5µs    med=5.81µs  max=1.09ms   p(90)=18.11µs p(95)=26.37µs
    http_req_tls_handshaking.......: avg=0s      min=0s       med=0s      max=0s       p(90)=0s      p(95)=0s
    http_req_waiting...............: avg=3.97ms  min=296.5µs  med=1.66ms  max=22.23ms  p(90)=14.29ms p(95)=16.52ms
```

| Line | Meaning |
|---|---|
| `http_req_blocked` | Waiting for a free connection before the request could start. |
| `http_req_connecting` | Opening the TCP connection. Mostly 0: connections are reused. |
| `http_req_tls_handshaking` | TLS setup. 0 here because the URL is plain `http`. |
| `http_req_sending` | Writing the request. |
| `http_req_waiting` | Waiting for the first byte of the reply. This is the server thinking (also called time to first byte). |
| `http_req_receiving` | Reading the reply. |

`http_req_duration` = sending + waiting + receiving. It does not include blocked or connecting time.

The three modes: `compact` (the default), `full`, and `disabled` (no summary). The old `--no-summary` flag
was removed in k6 v2; use `--summary-mode disabled`.

## The order to read it in

1. THRESHOLDS: pass or fail.
2. checks: were the answers right?
3. `http_req_failed`: how many errors.
4. `http_req_duration`: p(90) and p(95), on the `expected_response:true` line when there were errors.
5. `http_reqs` and `iterations`: did the test produce the load you planned?
