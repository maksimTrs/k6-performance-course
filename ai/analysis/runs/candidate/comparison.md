## s24-candidate-192234 compared with s24-baseline-192208

**Verdict: FAIL**

The two runs are not a like-for-like comparison: a fault switch differs between them. With that said, one endpoint regressed heavily, throughput fell with it, and everything else is unchanged or has too few samples to judge.

- **[warning] The runs differ in more than the code**: The candidate ran with the fault slow_supplier switched on. Treat every difference below as possibly caused by that switch.
  - `environment/faults/slow_supplier` = `True`
  - Next: Rerun the candidate with the same fault settings as the baseline.
- **[critical] Recommendations regressed**: The recommendations p95 went from 55.72 ms to 2961.12 ms and the median from 13.68 ms to 2451.35 ms. The comparison marks both as a regression.
  - `comparison/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)/baseline` = `55.72`
  - `comparison/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)/candidate` = `2961.12`
  - `comparison/http_req_duration{name:GET /api/products/{id}/recommendations}/med/baseline` = `13.68`
  - `comparison/http_req_duration{name:GET /api/products/{id}/recommendations}/med/candidate` = `2451.35`
  - `comparison/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)/verdict` = `regression`
  - Next: Compare one trace of this endpoint from each run.
- **[warning] Throughput fell, as a consequence**: Requests per second fell from 21.0851 to 8.2721. With a fixed number of virtual users this follows from slower responses; it is the same problem seen from the other side, not a second one.
  - `comparison/http_reqs/rate/baseline` = `21.0851`
  - `comparison/http_reqs/rate/candidate` = `8.2721`
  - `comparison/http_reqs/rate/verdict` = `regression`
  - Next: None beyond C2.
- **[info] The global p95 moved because of one endpoint**: The global p95 went from 40.03 ms to 2832.98 ms while the global median is marked as unchanged.
  - `comparison/http_req_duration/p(95)/baseline` = `40.03`
  - `comparison/http_req_duration/p(95)/candidate` = `2832.98`
  - `comparison/http_req_duration/med/verdict` = `same`
  - Next: None.
- **[info] No verdict for login, cart and checkout**: These three endpoints are marked too_few_samples in both statistics, so the comparison says nothing about them.
  - `comparison/http_req_duration{name:POST /api/orders}/p(95)/verdict` = `too_few_samples`
  - `comparison/http_req_duration{name:POST /api/auth/login}/p(95)/verdict` = `too_few_samples`
  - `comparison/http_req_duration{name:POST /api/cart/items}/p(95)/verdict` = `too_few_samples`
  - Next: Run longer to get at least a few hundred samples per endpoint.

**What this data cannot tell us**
- Whether the code changed anything. The environment differed, so this comparison cannot separate code from configuration.
- Where the recommendations time is spent. Needs traces from both runs.

_Findings drafted by a recorded reply (offline mode, hand-written for the course) from the results pack. Every number above was checked against the pack by code._
