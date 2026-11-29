# LogQL queries for one test run

Grafana > Explore > data source **Loki**. Replace `logs-demo-1` with your test id.
All of these are run by `04_check_logs.sh`.

## 1. Everything SlowShop logged because of this run

`service_name` is a label (indexed). `testid` is not a label: it is **structured metadata** that the
OpenTelemetry agent copied from the request's baggage, so it goes after the pipe.

```logql
{service_name="slowshop"} | testid="logs-demo-1"
```

## 2. Only the errors of this run

```logql
{service_name="slowshop"} | testid="logs-demo-1" | detected_level="error"
```

## 3. Errors per scenario (the baggage also carried the scenario name)

```logql
sum by (scenario) (count_over_time({service_name="slowshop"} | testid="logs-demo-1" | detected_level="error" [1m]))
```

## 4. What k6 itself logged in this run

These lines came from `--log-output=loki=...,label.app=k6,label.testid=logs-demo-1`. Here `testid` IS a
label, because we set it with `label.testid=` on the command line.

```logql
{app="k6", testid="logs-demo-1"}
```

## 5. Only the failed requests k6 reported

```logql
{app="k6", testid="logs-demo-1"} |= "request failed"
```

## 6. From a k6 line to the server's line for the same request

Copy a `trace_id` from a line of query 5 and search the server's logs for it. Same request, both sides.

```logql
{service_name="slowshop"} | trace_id="PASTE_TRACE_ID_HERE"
```

In Grafana, open a server log line: the field **trace_id** has a button **Open trace in Tempo**. That link
is the derived field configured in `stack/observability/grafana/provisioning/datasources/datasources.yaml`.

## 7. The same thing for raw container output (no agent needed)

Alloy also ships every container's stdout. No test id here, only time and text, which is why the
baggage route above is worth setting up.

```logql
{container="slowshop-app-1"} |= "ERROR"
```
