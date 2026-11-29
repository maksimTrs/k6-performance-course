# Every query shown on screen in this section, by lesson

Replace `<testid>`, `<trace id>`, `<run start>` with your own values. The lesson files hold the same queries with
explanations: `04_logs_queries.md` (LogQL), `05_traceql.md` (TraceQL), `07_walkthrough.md` (the spike walkthrough).

## Meet Loki, Tempo and Pyroscope (the tour)
- Loki: `{service_name="slowshop"}`
- Tempo (TraceQL): `{ resource.service.name = "slowshop" }`
- Pyroscope: `{service_name="slowshop"}`, profile type `process_cpu`

## Instrumenting SlowShop with the OpenTelemetry Java agent
- Check the merged compose file:
  `docker compose -p slowshop -f ../../../apps/slowshop/docker-compose.yml -f 02_slowshop.override.yaml config | grep -E 'COPY_FROM_BAGGAGE|OTEL_JAVAAGENT_EXTENSIONS|OTEL_ENABLED|CAPTURE_REQUEST_HEADERS' | sort -u`
- Tempo: the trace id printed by `02_instrument_slowshop.sh`
- Loki: `{service_name="slowshop"} | testid="<agent-check id>"`

## Logs in Loki, filtered to one test run
- `{service_name="slowshop"} | testid="<testid>" | detected_level="error"`
- `{app="k6", testid="<testid>"} |= "request failed"`
- `{service_name="slowshop"} | trace_id="<trace id from a k6 line>"`

## Trace context from k6
- Tempo: `<trace id from a SLOW line>`
- `{ resource.service.name = "slowshop" && span.testid = "<testid>" && span.http.route = "/api/products/{id}/recommendations" && duration > 10ms }`

## k6 native tracing
- `{ resource.service.name = "k6" }` (with the run's time range: Tempo search needs one)

## From p99 spike to trace to slow span
- Dashboards `k6 test run` (testid = your run) and `SlowShop service`, time range = the run
- Tempo: the trace id behind an exemplar dot
- `{service_name="slowshop"} | testid="<testid>" | detected_level=~"warn|error"`

## Profiles in Pyroscope
- `{service_name="slowshop"}`, profile type `process_cpu`, then `mutex:delay:nanoseconds:mutex:count` (lock)
- `python3 08_top_functions.py slowshop 10m` and `python3 08_top_functions.py slowshop 10m lock`

## Baggage: labelling profiles by scenario
- `{service_name="quickpizza"}` grouped by `k6_scenario`; then `{service_name="quickpizza", k6_scenario="order"}`
- `python3 09_profile_by_label.py quickpizza k6_scenario 5m` and `... k6_name 5m`

## Database view
- SQL in `10_database_view.sh`; Loki: `{container="slowshop-postgres-1"} |= "duration:" |= "FROM orders WHERE user_id"`
- Dashboard `Database (Postgres)`: panels "Rows read by sequential scans per second, by table", "Top statements by time spent per second"

## Exemplars
- Dashboard `SlowShop service`, panel "Duration: percentiles"; Tempo: the exemplar's trace id
