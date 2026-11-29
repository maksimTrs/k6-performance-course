#!/usr/bin/env bash
# Same test three ways; which p95 does Prometheus give?
# Run:  ./05_compare_percentiles.sh
# Every request in 05_native_histograms.js takes about 120 ms.
# So the right p95 is about 121 ms. Watch what each setup reports.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
SCRIPT=05_native_histograms.js
PROM="${PROM_URL:-http://localhost:9090}"
export K6_OTEL_GRPC_EXPORTER_ENDPOINT=localhost:4317 K6_OTEL_GRPC_EXPORTER_INSECURE=true
export K6_OTEL_METRIC_PREFIX=k6_ K6_OTEL_EXPORT_INTERVAL=5s
RUN="${RUN_ID:-$(date +%H%M%S)}"
ask() { curl -s -G "$PROM/api/v1/query" --data-urlencode "query=$1" | python3 -c "import json,sys; r=json.load(sys.stdin)['data']['result']; print('%.1f ms' % float(r[0]['value'][1]) if r else 'no data')"; }
series() { curl -s -G "$PROM/api/v1/series" --data-urlencode "match[]={__name__=~\"k6_http_req_duration.*\",testid=\"$1\"}" | python3 -c "import json,sys; print(', '.join(sorted({s['__name__'] for s in json.load(sys.stdin)['data']})) or 'none')"; }

# ---
# Run 1: the default. k6 sends a classic histogram: 15 fixed buckets.
# 120 ms falls in the bucket "100 to 250". Prometheus assumes the
# requests are spread evenly inside a bucket, so its p95 lands near the
# top of it. A dashboard would show about 240 ms for a 120 ms service.
echo "== run 1: default (classic buckets)"
k6 run --quiet -o opentelemetry --tag testid="hist-classic-$RUN" "$SCRIPT" | grep K6_EXACT
sleep 6
echo "series:      $(series "hist-classic-$RUN")"
echo "Prometheus p95: $(ask "histogram_quantile(0.95, sum by (le) (k6_http_req_duration_milliseconds_bucket{testid=\"hist-classic-$RUN\"}))")"

# ---
# Run 2: the k6 feature flag. "k6 features" lists native-histograms, and
# the flag is accepted. But on k6 v2.4.0 it only changes the deprecated
# remote-write output. With -o opentelemetry the data is still classic
# buckets: same series names, same wrong p95. Easy to miss, so we prove it.
echo; echo "== run 2: --features native-histograms with the OpenTelemetry output"
k6 features
k6 run --quiet --features native-histograms -o opentelemetry --tag testid="hist-flag-$RUN" "$SCRIPT" 2>&1 | grep -E "K6_EXACT|feature"
sleep 6
echo "series:      $(series "hist-flag-$RUN")"
echo "Prometheus p95: $(ask "histogram_quantile(0.95, sum by (le) (k6_http_req_duration_milliseconds_bucket{testid=\"hist-flag-$RUN\"}))")"

# ---
# Run 3: what works with OpenTelemetry today. This is a standard
# OpenTelemetry SDK setting, not a k6 one: send histograms in the
# exponential format. Buckets are then tiny near small values and grow
# with the value, with no fixed list. Prometheus stores that as a native
# histogram: ONE series (no _bucket, _sum, _count) and a p95 that is right.
echo; echo "== run 3: exponential histograms (native histograms in Prometheus)"
OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION=base2_exponential_bucket_histogram \
  k6 run --quiet -o opentelemetry --tag testid="hist-native-$RUN" "$SCRIPT" | grep K6_EXACT
sleep 6
echo "series:      $(series "hist-native-$RUN")"
# ---
# The query changes shape too. No "_bucket" and no "by (le)": the buckets
# live inside each sample, so you just sum the histograms.
echo "Prometheus p95: $(ask "histogram_quantile(0.95, sum(k6_http_req_duration_milliseconds{testid=\"hist-native-$RUN\"}))")"
echo "Prometheus p99: $(ask "histogram_quantile(0.99, sum(k6_http_req_duration_milliseconds{testid=\"hist-native-$RUN\"}))")"

echo; echo "testids for Grafana: hist-classic-$RUN  hist-flag-$RUN  hist-native-$RUN"
