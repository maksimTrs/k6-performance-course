# The observability stack

One compose file. Everything k6, QuickPizza and SlowShop send ends up here, and Grafana reads all of it.

```bash
cd stack/observability
docker compose -p obs up -d          # start (11 containers)
docker compose -p obs ps
python3 tools/check_dashboards.py    # which dashboard panels have data right now
docker compose -p obs down           # stop, keep the data;  add -v to delete it
```

| Port | What | Notes |
|---|---|---|
| 3000 | Grafana 13.3 | no login, anonymous admin; dashboards in the folder "k6 course" |
| 9090 | Prometheus 3.16 | OTLP receiver, remote-write receiver, exemplar storage, native histograms |
| 3100 | Loki 3.7 | OTLP logs (structured metadata) and container logs |
| 3200 | Tempo 3.1 | traces; metrics generator writes span metrics and service graph to Prometheus |
| 4040 | Pyroscope 2.4 | profiles (the Java and Go agents push straight here) |
| 4317 / 4318 | Alloy 1.22 | the OTLP door, gRPC / HTTP. Send everything here |
| 12345 | Alloy UI | `/graph` draws the pipeline |
| 9100 | node-exporter | host network |

Not published on the host: cAdvisor, process-exporter, postgres-exporter, redis-exporter.

## How data gets in

```
k6  --out opentelemetry ------------+
SlowShop (OTel Java agent) ---------+--> Alloy :4317 --> metrics --> Prometheus /api/v1/otlp
QuickPizza (OTLP) ------------------+                --> logs    --> Loki /otlp
                                                     --> traces  --> Tempo --> span metrics --> Prometheus
every container's stdout  ------------> Alloy (Docker) -----------> Loki
SlowShop / QuickPizza profilers ---------------------------------> Pyroscope :4040
exporters, SlowShop /actuator/prometheus  <--- scraped by ------- Prometheus
```

Why Alloy and not the plain OpenTelemetry Collector: it is a Collector distribution (the `otelcol.*` blocks
are the Collector's components), it also reads container logs from Docker for Loki, it is what QuickPizza's
own compose file uses, and its UI draws the pipeline. Both images are on the box; one was enough.

## Sending k6 metrics

```bash
source stack/observability/k6-otel.env
k6 run -o opentelemetry --tag testid=my-run-1 script.js
```

`k6-otel.env` sets the endpoint, the `k6_` prefix, a 5 s export interval and exponential histograms.
In Prometheus:

| k6 metric | Prometheus series |
|---|---|
| Counter `http_reqs` | `k6_http_reqs_total` |
| Rate `http_req_failed` | `k6_http_req_failed_total{condition="nonzero"\|"zero"}` |
| Gauge `vus` | `k6_vus` |
| Trend `http_req_duration` | `k6_http_req_duration_milliseconds` (native histogram), or `..._bucket/_sum/_count` without the exponential setting |

Every k6 tag is a label: `testid`, `scenario`, `name`, `status`, `method`, `group`, `check`.

## Sending the test id to the server

Send `baggage: testid=<run>,scenario=<name>` (and a `traceparent`) on each request. SlowShop started with
`sections/15-server-observability/final/02_otel_agent.env` copies baggage onto its spans and log lines:

- Tempo: `{ resource.service.name = "slowshop" && span.testid = "my-run-1" }`
- Loki: `{service_name="slowshop"} | testid="my-run-1"`

Helpers for k6: `sections/15-server-observability/final/lib/context.js`.

## Dashboards (provisioned from `grafana/dashboards/*.json`)

| Dashboard | uid | Reads |
|---|---|---|
| k6 test run | `k6-test-run` | k6 metrics, filtered by `testid`, `scenario`, `name` |
| SlowShop service | `slowshop-service` | RED from the Java agent; JVM, Hikari, Tomcat from Micrometer; logs |
| Database (Postgres) | `database-postgres` | postgres_exporter incl. pg_stat_statements |
| Redis | `redis` | redis_exporter |
| Host and containers | `host-containers` | node-exporter, cAdvisor |
| Load generator health | `load-generator-health` | process-exporter (the k6 process), node-exporter, k6 metrics |

The JSON is generated: edit `tools/build_dashboards.py`, run it, commit both. Annotations tagged `k6`
(lesson 14.7) show on every dashboard.

## Data sources and the links between them

`grafana/provisioning/datasources/datasources.yaml`: Prometheus exemplars open Tempo (`trace_id`); Loki
lines link to Tempo by their `trace_id`; a Tempo span links to its logs in Loki, to span metrics in
Prometheus and to its profile in Pyroscope.

## Tools

| File | Does |
|---|---|
| `tools/build_dashboards.py` | writes the six dashboard JSON files |
| `tools/check_dashboards.py` | runs every dashboard query, lists empty panels, fails on an invalid query |
| `tools/screenshot.sh` | PNG of a Grafana page with headless Chrome |
| `tools/explore_url.py` | builds a Grafana Explore link for a Loki, Tempo, Prometheus or Pyroscope query |

## Things that surprise people (all seen on the build box)

- **A k6 gauge keeps its last value for 5 minutes** after the run ended (Prometheus lookback). Dashboards
  use `max_over_time(k6_vus[$__interval])`.
- **`--features native-histograms` does nothing for `-o opentelemetry`** on k6 v2.4.0; it switches the
  deprecated remote-write output. For OpenTelemetry set
  `OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION=base2_exponential_bucket_histogram`.
- **Classic buckets are coarse.** k6's default edges are 0, 5, 10, 25, 50, 75, 100, 250, 500 ... ms; a
  steady 121 ms service shows a p95 of about 242 ms.
- **One `--tag` replaces every tag in `options.tags`** unless `--features merge-run-tags` is on.
- **Counters and the first seconds of a run.** Prometheus runs with `created-timestamp-zero-ingestion`, so
  a counter's start is stored as 0 and `rate()` sees the first export too.
- **SlowShop or its database not running** only turns their scrape targets red (`pg_up 0`, `redis_up 0`).
- **`.env`**: copy `.env.example` only if SlowShop's Postgres or Redis use other credentials.
- A second SlowShop on another port: see `prometheus/targets/README.md`.
