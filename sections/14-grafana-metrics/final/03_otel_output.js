// k6 metrics over OpenTelemetry to Prometheus
// Run:
//   export K6_OTEL_GRPC_EXPORTER_ENDPOINT=localhost:4317
//   export K6_OTEL_GRPC_EXPORTER_INSECURE=true
//   export K6_OTEL_METRIC_PREFIX=k6_
//   export K6_OTEL_EXPORT_INTERVAL=5s
//   k6 run -o opentelemetry --tag testid=otel-first-run 03_otel_output.js
// Then: Grafana > Explore > Prometheus > k6_http_reqs_total{testid="otel-first-run"}
//   requests per second by name: sum by (name) (rate(k6_http_reqs_total{testid="otel-first-run"}[30s]))
//
// The script is ordinary. Everything new in this lesson is on the command
// line: "-o opentelemetry" plus four environment variables.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Two custom metrics, so we can see how each k6 metric TYPE arrives in
// Prometheus. A Counter becomes a counter (name gets _total).
// A Trend becomes a histogram (_bucket, _sum, _count).
// The second argument "true" on a Trend says "these are times", which
// gives the metric the unit milliseconds and the name suffix _milliseconds.
const pizzasOrdered = new Counter('pizzas_ordered');
const quoteTime = new Trend('quote_time', true);

// ---
// A short, fixed run: 5 users for 30 seconds.
// The threshold is here to make one point: thresholds are judged by k6
// itself at the end of the run. Sending metrics to Prometheus does not
// replace them, and Prometheus does not know about them.
export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

// ---
// Three requests per iteration. Each one has a "name" tag.
// In Prometheus every tag is a label, and every different label value is
// a separate time series. Without a name, a URL with an id in it
// (/api/pizza/123, /api/pizza/124 ...) makes one series per id and the
// database fills up with series nobody can read.
export default function () {
  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  quoteTime.add(quotes.timings.duration);
  check(quotes, { 'quotes: status 200': (r) => r.status === 200 });

  const names = http.get(`${BASE_URL}/api/names`, { tags: { name: 'GET /api/names' } });
  check(names, { 'names: status 200': (r) => r.status === 200 });

  // ---
  // The Authorization header is how QuickPizza knows a user; any 16
  // characters work as a token. A successful order adds 1 to our Counter.
  const pizza = http.post(
    `${BASE_URL}/api/pizza`,
    JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false }),
    {
      headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' },
      tags: { name: 'POST /api/pizza' },
    },
  );
  if (check(pizza, { 'pizza: status 200': (r) => r.status === 200 })) {
    pizzasOrdered.add(1);
  }

  sleep(1);
}
