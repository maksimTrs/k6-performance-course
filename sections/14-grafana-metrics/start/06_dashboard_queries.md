# The queries behind the k6 dashboard

Built on camera in Grafana: Dashboards > New > New dashboard > Add visualization > Prometheus.
Each block below is one panel. Type the query in **Code** mode. The finished result is the provisioned
dashboard **k6 test run** (`stack/observability/grafana/dashboards/k6-test-run.json`).

Run `06_dashboard_load.js` first so there is data: testid `dash-demo`.
Every query here is checked by `06_check_queries.py` against the live Prometheus.

## 0. Three variables (Dashboard settings > Variables)

So one dashboard serves every run, scenario and request.

| Name | Type | Query | Options |
|---|---|---|---|
| `testid` | Query | `label_values(k6_vus, testid)` | sort: alphabetical desc |
| `scenario` | Query | `label_values(k6_iterations_total{testid=~"$testid"}, scenario)` | multi-value, include All, custom all value `.*` |
| `name` | Query | `label_values(k6_http_reqs_total{testid=~"$testid", scenario=~"$scenario"}, name)` | multi-value, include All, custom all value `.*` |

## 1. Virtual users (time series)

The trap: a plain `k6_vus{...}` keeps drawing the last value for five minutes after the test ended,
because Prometheus looks back that far for the latest sample. `max_over_time` over the panel's own
interval only draws where samples exist. Set the panel's **Min interval** to `15s`.

```promql
max(max_over_time(k6_vus{testid=~"$testid"}[$__interval]))
```

## 2. Rate: requests per second by scenario (time series, stacked)

A counter only goes up. `rate()` turns it into "per second". `$__rate_interval` is Grafana's safe
window for rate: never shorter than four samples.

```promql
sum by (scenario) (rate(k6_http_reqs_total{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval]))
```

## 3. Errors: failed requests in percent (time series, unit Percent 0-100)

`http_req_failed` is one counter with a label `condition`. `nonzero` are the failures.
`or vector(0)` gives 0 when nothing failed, instead of an empty panel.

```promql
100 * (sum(rate(k6_http_req_failed_total{testid=~"$testid", scenario=~"$scenario", name=~"$name", condition="nonzero"}[$__rate_interval])) or vector(0))
  / sum(rate(k6_http_req_failed_total{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval]))
```

## 4. Errors: requests per second by status (time series, stacked)

Status `0` means no HTTP answer at all: a timeout or a refused connection.

```promql
sum by (status) (rate(k6_http_reqs_total{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval]))
```

## 5. Duration: p95 of everything (time series, unit milliseconds)

This is the native-histogram form (the run used `k6-otel.env`). No `_bucket`, no `le`.

```promql
histogram_quantile(0.95, sum(rate(k6_http_req_duration_milliseconds{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval])))
```

For a run that sent classic buckets the same panel needs the other form:

```promql
histogram_quantile(0.95, sum by (le) (rate(k6_http_req_duration_milliseconds_bucket{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval])))
```

The provisioned dashboard joins both with `or`, so it works for either kind of run.

## 6. Duration: p95 by scenario (time series)

`sum by (scenario)` before `histogram_quantile` gives one percentile per scenario.
Never average percentiles: add the histograms first, then take the percentile.

```promql
histogram_quantile(0.95, sum by (scenario) (rate(k6_http_req_duration_milliseconds{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval])))
```

## 7. Duration: p95 by request name (time series)

```promql
histogram_quantile(0.95, sum by (name) (rate(k6_http_req_duration_milliseconds{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__rate_interval])))
```

## 8. One number for the whole run: p95 (stat, query type Instant)

`increase(...[$__range])` covers the whole time range of the dashboard, so this is the p95 of the run,
not of the last minute. Compare it with `p(95)` in the k6 summary.

```promql
histogram_quantile(0.95, sum(increase(k6_http_req_duration_milliseconds{testid=~"$testid", scenario=~"$scenario", name=~"$name"}[$__range])))
```

## 9. Failing checks per second (time series)

```promql
sum by (check) (rate(k6_checks_total{testid=~"$testid", scenario=~"$scenario", condition="zero"}[$__rate_interval]))
```

## 10. Dropped iterations per second (time series)

Empty is good. A line here means the arrival-rate scenario ran out of VUs.

```promql
sum by (scenario) (rate(k6_dropped_iterations_total{testid=~"$testid", scenario=~"$scenario"}[$__rate_interval]))
```

## Save it

Dashboard settings > JSON Model shows the whole dashboard as JSON. That text is what lives in the repo.
A dashboard that exists only in one Grafana's database is lost with that Grafana.
