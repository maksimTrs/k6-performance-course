// k6 native tracing: spans per scenario and iteration (experimental)
// Run:
//   k6 features                         (native-tracing must be listed)
//   k6 run --features native-tracing --traces-output=otel --tag testid=native-trace-1 06_native_tracing.js
// The same over HTTP instead of gRPC:
//   k6 run --features native-tracing --traces-output=otel=http://localhost:4318,proto=http 06_native_tracing.js
// Then: Grafana > Explore > Tempo > { resource.service.name = "k6" }
//
// New in k6 v2.4. So far WE told the server which trace a request belongs
// to. Here k6 traces ITSELF: one trace for the run, with a span for each
// scenario, each virtual user and each iteration.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';

// ---
// Keep it SMALL. The whole run is one single trace, and every iteration
// adds a span to it. Ten thousand iterations make one trace with ten
// thousand spans, which no trace viewer shows well and which Tempo may
// cut off. This feature is for understanding and debugging a script's
// timeline, not for a full load test. Two scenarios, a handful of
// iterations each.
export const options = {
  scenarios: {
    browse: { executor: 'per-vu-iterations', exec: 'browse', vus: 2, iterations: 4 },
    search: { executor: 'shared-iterations', exec: 'search', vus: 3, iterations: 6, startTime: '2s' },
  },
};

// ---
// Nothing in the script turns tracing on. Both switches are on the
// command line:
//   --features native-tracing   the experimental feature flag
//   --traces-output=otel        where spans go (default: gRPC to 127.0.0.1:4317)
// The flag alone sends nothing; the output alone sends no execution spans.
export function browse() {
  const id = 1 + Math.floor(Math.random() * 10000);
  const res = http.get(`${BASE_URL}/api/products/${id}`, { tags: { name: 'GET /api/products/{id}' } });
  check(res, { 'product 200': (r) => r.status === 200 });
  sleep(0.3);
}

// ---
// One iteration that fails on purpose. A script error marks its
// iteration span as an error, so the broken iteration is red in Tempo
// and you can see which VU and which iteration number it was.
export function search() {
  const res = http.get(`${BASE_URL}/api/products?q=lamp&size=5`, { tags: { name: 'GET /api/products?q' } });
  check(res, { 'search 200': (r) => r.status === 200 });
  if (exec.scenario.iterationInTest === 3) {
    throw new Error('planted failure: iteration 3 of the search scenario');
  }
  sleep(0.2);
}

// ---
// What you do NOT get in v2.4.0, checked on this version:
//   - no span per HTTP request (only run, scenario, vu, iteration)
//   - no traceparent header added to your requests, so these spans are
//     not joined to the server's traces; keep sending traceparent
//     yourself (the trace-context lesson) for that
//   - setup() and teardown() are not traced
//   - the --tag values (testid) are not on the spans
// It is experimental: check "k6 features" after every upgrade.
