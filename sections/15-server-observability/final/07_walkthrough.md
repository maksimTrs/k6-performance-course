# The walkthrough: p99 spike -> trace -> slow span

Run `07_p99_to_span.js` with testid `spike-demo-1`, then do these seven steps in Grafana.
`07_follow_the_spike.sh spike-demo-1` does the same seven steps through the APIs and prints what each
one finds; it is the proof that every click below lands on data.

## 1. See the spike from the client side

Dashboard **k6 test run**, testid `spike-demo-1`. Panel **http_req_duration percentiles**: p99 goes from
tens of milliseconds to seconds for about 30 seconds, between the two yellow annotation lines. p50 barely moves.
That gap between p50 and p99 says "some requests, not all".

```promql
histogram_quantile(0.99, sum(rate(k6_http_req_duration_milliseconds{testid="spike-demo-1"}[1m])))
```

## 2. Which request?

Same dashboard, panel **p95 by request name**. One line leaves the others: `GET /api/products/{id}/recommendations`.

```promql
histogram_quantile(0.95, sum by (name) (rate(k6_http_req_duration_milliseconds{testid="spike-demo-1"}[1m])))
```

## 3. Does the server agree?

Dashboard **SlowShop service**. Panel **p95 duration by route**: the same route, the same time, the same
height. So the time is spent inside the server (or behind it), not on the network and not in k6.

```promql
histogram_quantile(0.95, sum by (le, http_route) (rate(http_server_request_duration_seconds_bucket{service_name="slowshop"}[1m])))
```

## 4. Is a resource saturated? (USE)

Same dashboard, row by row: CPU flat, heap normal, connection pool not full, **Tomcat threads busy** climbs.
Threads are busy but the CPU is idle, so they are **waiting** for something. Panel
**Outgoing HTTP (supplier) p95** shows for what: seconds.

```promql
histogram_quantile(0.95, sum by (le, server_address) (rate(http_client_request_duration_seconds_bucket{service_name="slowshop"}[1m])))
```

## 5. Pick one real request: the exemplar

Panel **p95 duration by route** has small dots on it. Each dot is an **exemplar**: one real request, with
its trace id. Hover a dot high up in the spike, click **Query with Tempo**.

No dots? The same request can be found with TraceQL (Explore > Tempo):

```traceql
{ resource.service.name = "slowshop" && span.testid = "spike-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 1s }
```

## 6. Read the trace

The trace opens. Top bar: `GET /api/products/{id}/recommendations`, about 2.5 s. Under it: two SQL
statements under a millisecond each, and one bar as wide as the whole request: the HTTP `GET` to the
supplier. Under that, in another colour, the supplier's own span: also about 2.5 s.

Conclusion you can defend: SlowShop itself did nothing wrong for 2.5 s. It waited for the supplier,
with no timeout.

## 7. Confirm in the logs

Click the top span > **Logs for this span**. Or in Explore > Loki:

```logql
{service_name="slowshop"} | testid="spike-demo-1" | detected_level=~"warn|error"
```

The line `FAULT slow_supplier -> ON` is there, at the minute the spike began: cause, with a timestamp.

## What to write in the report

"Between 14:02:30 and 14:03:00 p99 of the recommendations endpoint rose from 60 ms to 2.9 s. Every slow
trace shows the time in the outgoing call to the supplier service (example trace id ...). SlowShop has no
timeout on that call, so each slow supplier answer holds one worker thread. Fix: add a timeout and a
fallback; re-test." One metric, one trace, one log line, one fix.
