## Load test s24-baseline-192208

**Verdict: PASS**

All nine thresholds passed. Every endpoint is well inside its budget and no request failed. Three endpoints have too few samples to say more than that.

- **[info] All latency budgets met**: The global p95 is 40.03 ms against a budget of 500 ms. The slowest endpoint, recommendations, has a p95 of 55.72 ms.
  - `metrics/http_req_duration/p(95)` = `40.03`
  - `thresholds/http_req_duration/p(95)<500` = `passed`
  - `metrics/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)` = `55.72`
  - Next: None.
- **[info] No errors**: The failed-request rate is 0 and all 548 checks passed.
  - `metrics/http_req_failed/rate` = `0`
  - `metrics/checks/passes` = `548`
  - Next: None.
- **[warning] Login and checkout rest on few samples**: Login was called 10 times and checkout 47 times, so their percentiles are rough.
  - `metrics/http_req_duration{name:POST /api/auth/login}/count` = `10`
  - `metrics/http_req_duration{name:POST /api/orders}/count` = `47`
  - Next: Use a longer run before setting budgets for these two.

**What this data cannot tell us**
- Capacity. This was 10 virtual users for under half a minute; it says the system works at that level, not where it stops.

_Written by a model from the results pack. Every number above was checked against the pack by code._
