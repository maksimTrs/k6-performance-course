## Load test s24-candidate-192234

**Verdict: FAIL**

The run failed two latency thresholds. One endpoint, product recommendations, became slow for almost every call; the other endpoints stayed fast and nothing returned an error. The pack shows what is slow, not why.

- **[critical] Recommendations endpoint is far over its latency budget**: GET /api/products/{id}/recommendations has a p95 of 2961.12 ms against a budget of 500 ms, and its median is 2451.35 ms, so this is every call and not a slow tail.
  - `metrics/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)` = `2961.12`
  - `metrics/http_req_duration{name:GET /api/products/{id}/recommendations}/med` = `2451.35`
  - `thresholds/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)<500` = `failed`
  - Next: Open a trace of one slow recommendations request and see which span holds the time.
- **[warning] The overall p95 threshold failed because of that one endpoint**: The global http_req_duration p95 is 2832.98 ms and its threshold failed, while the global median is 2.33 ms: most requests are fast and one group of requests is very slow.
  - `metrics/http_req_duration/p(95)` = `2832.98`
  - `metrics/http_req_duration/med` = `2.33`
  - `thresholds/http_req_duration/p(95)<500` = `failed`
  - Next: Judge endpoints separately; the global number mixes two very different populations.
- **[info] Other endpoints are within budget**: The product list p95 is 3.29 ms and the product page p95 is 1.72 ms; both thresholds passed.
  - `metrics/http_req_duration{name:GET /api/products}/p(95)` = `3.29`
  - `metrics/http_req_duration{name:GET /api/products/{id}}/p(95)` = `1.72`
  - `thresholds/http_req_duration{name:GET /api/products}/p(95)<300` = `passed`
  - `thresholds/http_req_duration{name:GET /api/products/{id}}/p(95)<300` = `passed`
  - Next: None.
- **[info] Slow, not broken**: No request failed: the failed-request rate is 0 and all 232 checks passed.
  - `metrics/http_req_failed/rate` = `0`
  - `metrics/checks/passes` = `232`
  - `metrics/checks/fails` = `0`
  - Next: None.
- **[warning] The test applied less load than planned**: Only 232 requests were sent and the median iteration took 3964.19 ms. This test uses virtual users, so when the server slows down the users send less.
  - `metrics/http_reqs/count` = `232`
  - `metrics/iteration_duration/med` = `3964.19`
  - Next: Rerun with an arrival-rate executor to see the behaviour at a fixed request rate.
- **[info] A fault switch was on during the run**: The run metadata records the fault slow_supplier as switched on. That fits a slow recommendations call, but this pack alone does not connect the two.
  - `environment/faults/slow_supplier` = `True`
  - Next: Confirm with a trace that the time is spent in the call to the supplier.

**What this data cannot tell us**
- Root cause. The pack has client-side timings only. A trace of a slow request or the server's outbound-call metrics would show where the time goes.
- Whether the shop or its supplier is slow. Needs the span breakdown of GET /api/products/{id}/recommendations.
- Behaviour at the planned load. Request volume dropped with the slowdown, so capacity was not measured.

_Findings drafted by a recorded reply (offline mode, hand-written for the course) from the results pack. Every number above was checked against the pack by code._
