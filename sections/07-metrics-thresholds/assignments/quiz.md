# Quiz: Section 7, metrics, thresholds, tags, groups

1. **Which phases add up to `http_req_duration`?**
   - a) blocked + connecting + waiting
   - b) sending + waiting + receiving (correct)
   - c) connecting + tls + sending + waiting + receiving
   - d) waiting only

2. **Which metric type would you use for "share of orders that succeeded"?**
   - a) Counter
   - b) Gauge
   - c) Rate (correct)
   - d) Trend

3. **A check fails for 40 % of the requests and there are no thresholds. What is the exit code?**
   - a) 0 (correct)
   - b) 1
   - c) 99
   - d) 108

   Checks only count. A threshold on `checks` makes them fail the test.

4. **What does `delayAbortEval: '10s'` do?**
   - a) Waits 10 s after the test before the summary
   - b) Does not let this `abortOnFail` rule stop the test during the first 10 s (correct)
   - c) Delays every request by 10 s
   - d) Evaluates thresholds every 10 s

5. **Exit code 108 means:**
   - a) A threshold failed
   - b) The script called `exec.test.abort()` (correct)
   - c) k6 could not parse the script
   - d) The target returned 500

6. **A threshold `http_req_duration{name:checkout}: ['p(95)<300']` matches no request. What happens?**
   - a) The test fails
   - b) k6 prints a warning and exits 1
   - c) The rule passes with p(95)=0s (correct)
   - d) The rule is skipped and not shown

   Guard it with a count rule on the same slice.

7. **You call `GET /orders/{id}` for 500,000 different ids. Why is that a problem, and what fixes it?**
   - a) Too many requests; lower the rate
   - b) Every id becomes its own time series; set one `name` tag or use `http.url` (correct)
   - c) The ids are secret; hash them
   - d) k6 cannot build such URLs

8. **What is the `group` tag of a request made inside `group('rate', ...)` that is nested inside `group('order', ...)`?**
   - a) `rate`
   - b) `order/rate`
   - c) `::order::rate` (correct)
   - d) `order.rate`
