// Trace context from k6: finding the slow request's trace in Tempo
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=trace-demo-1 05_trace_context.js
// Then: Grafana > Explore > Tempo > TraceQL, the queries in 05_traceql.md.
//
// k6 says "one request took 900 ms". Which one? What did the server do
// in those 900 ms? If k6 chooses the trace id, k6 can tell you.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { randomBytes } from 'k6/crypto';
import exec from 'k6/execution';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';
const slowRequests = new Counter('slow_requests');
let slowest = 0;

export const options = {
  scenarios: {
    browse: { executor: 'constant-vus', vus: 8, duration: '40s' },
  },
};

// ---
// Bytes to hex text. randomBytes(16) gives an ArrayBuffer of 16 random
// bytes; a trace id is those bytes written as 32 lowercase hex characters.
function hex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ---
// The W3C "traceparent" header has four parts joined by dashes:
//   00         the version, always 00 today
//   trace id   32 hex characters: names this request across ALL services
//   parent id  16 hex characters: the span that made the call. k6 has no
//              real span, so a random id stands for "the k6 request"
//   01         the "sampled" flag: please record this one
// A server with OpenTelemetry reads the header and continues the SAME
// trace instead of starting its own. That is the whole trick.
function newTrace() {
  const traceId = hex(randomBytes(16));
  return { traceId, header: `00-${traceId}-${hex(randomBytes(8))}-01` };
}

// ---
// One helper so every request gets a fresh trace. A new trace per
// REQUEST, not per iteration: you want to open one slow request, not a
// bundle of three. The test id rides along as baggage and the server
// copies it onto its spans (the Java agent lesson), so Tempo can filter by run.
function tracedGet(url, name) {
  const trace = newTrace();
  const testid = exec.test.options.tags.testid || 'no-testid';
  const res = http.get(url, {
    headers: { traceparent: trace.header, baggage: `testid=${testid},scenario=${exec.scenario.name}` },
    tags: { name },
  });

  // ---
  // The link back from k6 to the trace. Printing every trace id would
  // drown the output, so log only the requests worth opening: failures,
  // and any request that is this VU's slowest so far. "slowest" is a
  // plain variable: every VU runs its own copy of the script, so each VU
  // keeps its own record. The first 3 iterations are warm-up: they are
  // neither logged nor counted, so the record starts on a warm server.
  if (exec.vu.iterationInScenario < 3) return res;
  if (res.status >= 500 || res.timings.duration > slowest) {
    slowRequests.add(1, { name });
    console.log(`SLOW ${name} ${res.timings.duration.toFixed(0)}ms status=${res.status} trace_id=${trace.traceId}`);
  }
  slowest = Math.max(slowest, res.timings.duration);
  return res;
}

// ---
// The journey. The recommendations call goes through SlowShop to a second
// service (the supplier), so its trace has spans from two services.
export default function () {
  const id = 1 + Math.floor(Math.random() * 10000);
  check(tracedGet(`${BASE_URL}/api/products?page=${id % 50}&size=20`, 'GET /api/products'), { 'list 200': (r) => r.status === 200 });
  check(tracedGet(`${BASE_URL}/api/products/${id}`, 'GET /api/products/{id}'), { 'product 200': (r) => r.status === 200 });
  check(tracedGet(`${BASE_URL}/api/products/${id}/recommendations`, 'GET /api/products/{id}/recommendations'), {
    'recommendations 200': (r) => r.status === 200,
  });
  sleep(0.5);
}

// ---
// There is a ready-made library for this: jslib "http-instrumentation-tempo".
// One line, tempo.instrumentHTTP({ propagator: 'w3c' }), adds a traceparent
// to every http call. We wrote it by hand once so the header is not magic,
// and because the hand-made version lets us log the id of the slow ones.
