#!/usr/bin/env bash
# InfluxDB and Prometheus remote write: deprecated, and how to migrate
# Run:  ./04_deprecated_outputs.sh
# Most k6 + Grafana tutorials on the internet use one of two outputs:
#   -o influxdb=...                 (InfluxDB v1)
#   -o experimental-prometheus-rw   (Prometheus remote write)
# Since k6 v2.4.0 both print a deprecation warning and both are planned for
# removal in k6 v3. We run each ONCE, read the warning, then migrate.
# Do not build anything new on them.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
SCRIPT=04_small_load.js
PROM="${PROM_URL:-http://localhost:9090}"
count() { curl -s -G "$PROM/api/v1/query" --data-urlencode "query=$1" | python3 -c "import json,sys; r=json.load(sys.stdin)['data']['result']; print(r[0]['value'][1] if r else 'no data')"; }

# ---
# Old way 1: InfluxDB. It needs its own database server, so start a
# throw-away InfluxDB 1.8 container just for this demo.
# Watch for the line with level=warning in the k6 output.


# ---
# Old way 2: Prometheus remote write. k6 pushes straight to Prometheus
# at /api/v1/write. It works, and it warns.
# Note how this output shapes a Trend: no histogram, only one ready-made
# number per series, by default the p99 (k6_http_req_duration_p99), and
# one per request name. You cannot combine them into "p99 of the whole
# test", and you cannot ask for a p95 afterwards: it was never stored.


# ---
# The migration: same script, same Prometheus, different door.
#   -o experimental-prometheus-rw      becomes  -o opentelemetry
#   K6_PROMETHEUS_RW_SERVER_URL=...    becomes  K6_OTEL_GRPC_EXPORTER_ENDPOINT=host:4317
# The data goes k6 -> Alloy (4317) -> Prometheus. No warning this time.


# ---
# What changes in your dashboards when you migrate. Three things:
#   1. Rates.   old: k6_http_req_failed_rate (a ready-made gauge)
#               new: k6_http_req_failed_total{condition="nonzero"} / all conditions
#   2. Trends.  old: k6_http_req_duration_p99 (ready-made, in SECONDS)
#               new: histogram_quantile(0.99, ..._milliseconds_bucket) (you compute it, in MS)
#   3. Counters keep their name: k6_http_reqs_total in both.
