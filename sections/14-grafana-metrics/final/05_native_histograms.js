// Native histograms for accurate percentiles
// Run (three times, see 05_compare_percentiles.sh which does it for you):
//   ./05_compare_percentiles.sh
// One run alone:
//   OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION=base2_exponential_bucket_histogram \
//   K6_OTEL_GRPC_EXPORTER_INSECURE=true K6_OTEL_METRIC_PREFIX=k6_ K6_OTEL_EXPORT_INTERVAL=5s \
//   k6 run -o opentelemetry --tag testid=hist-native 05_native_histograms.js
//
// A test where we KNOW the right answer, so we can catch the dashboard
// telling us something else.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A fixed amount of work so every run is the same size: 4 users share
// 240 requests. We also ask the summary for p(99).
export const options = {
  vus: 4,
  iterations: 240,
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

// ---
// Every request asks QuickPizza to wait 120 milliseconds, so every
// response takes about 120 ms and the true p95 is about 121 ms.
// 120 is chosen on purpose: it sits between two of the fixed bucket
// edges, 100 and 250. A classic histogram only knows "it was somewhere
// between 100 and 250" and has to guess where.
export default function () {
  http.get(`${BASE_URL}/api/delay/0.12`, { tags: { name: 'GET /api/delay' } });
}

// ---
// k6 itself always knows the exact percentiles: it keeps every sample in
// memory until the end. Print its p95 on one line that the compare
// script can read, and keep the normal summary too.
export function handleSummary(data) {
  const d = data.metrics.http_req_duration.values;
  return {
    stdout:
      textSummary(data, { enableColors: false }) +
      `\n\nK6_EXACT p50=${d.med.toFixed(1)} p95=${d['p(95)'].toFixed(1)} p99=${d['p(99)'].toFixed(1)} (ms, computed by k6 from every sample)\n`,
  };
}
