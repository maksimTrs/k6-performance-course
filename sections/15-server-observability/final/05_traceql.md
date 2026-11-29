# TraceQL: finding the traces of one run

Grafana > Explore > data source **Tempo** > query type **TraceQL**. Replace `trace-demo-1` with your test id.
All of these are run by `05_find_traces.sh`.

## 1. One exact request

Paste a `trace_id` that k6 printed on a `SLOW ...` line into the search box. No query language needed:
a 32-character id is the fastest lookup Tempo has.

## 2. Every trace of this run

`resource.` is about the service that sent the span. `span.` is about one span. `testid` is on the span
because SlowShop's agent copied it from the baggage k6 sent.

```traceql
{ resource.service.name = "slowshop" && span.testid = "trace-demo-1" }
```

## 3. Only the slow ones

`duration` is the length of a single span. `kind = server` keeps the span for the incoming HTTP request,
which is the one whose duration k6 also measured.

```traceql
{ resource.service.name = "slowshop" && span.testid = "trace-demo-1" && kind = server && duration > 100ms }
```

## 4. Slow requests of one endpoint

`http.route` is the URL pattern, with `{id}` instead of the real id. Same idea as the `name` tag in k6.

```traceql
{ resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 10ms }
```

## 5. Requests of this run that failed on the server

```traceql
{ resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.response.status_code >= 500 }
```

## 6. Traces where the time was lost in the OTHER service

Two span filters joined by `&&` mean: the same trace contains a span matching the first AND a span
matching the second. Read it as: a SlowShop request of this run in which the supplier service spent more
than 5 ms.

```traceql
{ resource.service.name = "slowshop" && span.testid = "trace-demo-1" } && { resource.service.name = "supplier" && duration > 5ms }
```

TraceQL also has structural operators, `>` (child) and `>>` (descendant). On this stack they return
nothing for traces started by k6 (checked on Tempo 3.1.1): the trace's root span, k6's own side, never
reaches Tempo, and without a root the parent/child structure of the trace is not indexed. `&&` does not
need the structure, so it works.

## 7. Traces with a slow SQL statement

Database spans carry `db.system.name`. This finds requests of this run where one statement took over 20 ms.
On a healthy SlowShop it finds nothing, which is the right answer. Keep it for the spike walkthrough and the bottleneck lab.

```traceql
{ span.testid = "trace-demo-1" && span.db.system.name = "postgresql" && duration > 20ms }
```

## A thing you will see in the results

The root of each trace says `<root span not yet received>`. That is correct, not a fault: our
`traceparent` named a parent span (k6's side of the call) and k6 never sends that span to Tempo. The
server's spans are all there.

## Reading the trace

Open any result. Top bar = the whole request. Each bar below is one step, indented under its caller,
as long as it took. The widest bar that has no wide child is where the time went.
