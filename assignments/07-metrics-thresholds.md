# Section 8: Write the quality gate for the QuickPizza order flow

A hands-on task for this section: write the quality gate for the QuickPizza order flow. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

The team wants a k6 test that can run in a pipeline and say yes or no to a release.
You write the test and, more important, the gate.
Target: QuickPizza on `http://localhost:3333`. Use the header `Authorization: token abcdef0123456789`.

### The promises (SLOs)

| Flow 
| What it does 
| Availability 
| Latency 
|

|---|---|

| recommend 
| `POST /api/pizza` 
| 99.5 % 
| 95 % within 300 ms, 99 % within 600 ms 
|

| rate 
| `POST /api/ratings` with the pizza id 
| 99.9 % 
| 95 % within 200 ms 
|

| read 
| `GET /api/pizza/{id}` for a pizza you just got 
| 99.5 % 
| 95 % within 100 ms 
|

### What to build

- Load: an open model, 10 orders per second for 20 seconds. One order = recommend, read, rate.
- Tag every request with `flow` = `recommend`, `read` or `rate`.
- `GET /api/pizza/{id}` must be ONE time series, not one per id.
- A custom Trend `order_duration` for the whole order, and a custom Rate `order_ok`.
- Thresholds:
- per flow: errors and latency from the table
- `order_duration`: p(95) under 600 ms
- `order_ok`: above 99 %
- checks: above 99 %
- the test sent the planned load: no dropped iterations, at least 190 orders
- a circuit breaker: abort when more than 20 % of all requests fail, but not in the first 5 seconds
- In `setup()`: stop with `exec.test.abort()` when `GET /ready` is not 200.
- Prove the gate works. Add `-e BREAK=1` that sends 30 % of the read steps to `/api/status/500`.
   The run must fail with exit code 99, and only the rules that should be red may be red:
   the read errors, `order_ok` and `checks`. The circuit breaker must stay quiet (10 % of all requests fail, the limit is 20 %).

### Check yourself

- `k6 run solution.js ; echo $?` prints 0.
- `k6 run -e BREAK=1 solution.js ; echo $?` prints 99.
- `k6 run -e BASE_URL=http://localhost:18099 solution.js ; echo $?` prints 108.
- With `--out json=out.json`, `python3 ../support/series_count.py out.json` shows 3 distinct names for `http_req_duration`
  (4 with the `/ready` call in setup).

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/07-metrics-thresholds/assignments/` (brief.md, quiz.md, solution.js).
