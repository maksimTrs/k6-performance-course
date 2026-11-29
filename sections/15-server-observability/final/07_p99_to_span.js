// From p99 spike to trace to slow span
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=spike-demo-1 07_p99_to_span.js
// Then follow 07_walkthrough.md: dashboard -> exemplar -> trace -> span -> logs.
//
// A steady load for 90 seconds. In the middle, for 30 seconds, something
// on the server goes wrong. Pretend you do not know what. The job is to
// get from "the p99 line jumped" to "this exact step is slow" by
// clicking, not by guessing.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { browse, buy, setFault, BASE_URL } from './lib/shop.js';
import { contextHeaders, testId } from './lib/context.js';

// ---
// Three scenarios. Two are the usual users. The third, "incident", is
// not load at all: it is one VU that does one thing at a set time.
// startTime delays a scenario, so it sleeps for the first 30 seconds.
// Using a scenario as a timer keeps the whole experiment in one script
// and one run, so the timing is the same every time you repeat it.
export const options = {
  scenarios: {
    browse: { executor: 'constant-vus', exec: 'browseJourney', vus: 10, duration: '90s' },
    buy: { executor: 'constant-arrival-rate', exec: 'buyJourney', rate: 3, timeUnit: '1s', duration: '90s', preAllocatedVUs: 8, maxVUs: 20 },
    incident: { executor: 'per-vu-iterations', exec: 'incident', vus: 1, iterations: 1, startTime: '30s', maxDuration: '50s' },
  },
  // ---
  // The threshold a real test would have. It will FAIL in this run, on
  // purpose: the point of the lesson is what you do after the red line.
  thresholds: {
    'http_req_duration{scenario:browse}': ['p(99)<500'],
  },
};

export function browseJourney() {
  browse(() => contextHeaders().headers);
  sleep(0.5);
}

export function buyJourney() {
  buy(() => contextHeaders().headers);
}

// ---
// The incident: switch the slow_supplier fault ON, wait 30 seconds,
// switch it OFF. While it is on, the supplier service behind SlowShop
// answers in 2 to 3 seconds and SlowShop has no timeout for that call.
// We also drop two annotations into Grafana so the graphs show when.
export function incident() {
  const baggage = { baggage: `testid=${testId()},scenario=incident` };
  setFault('slow_supplier', true, baggage);
  annotate('incident start (slow_supplier ON)');
  sleep(30);
  setFault('slow_supplier', false, baggage);
  annotate('incident end (slow_supplier OFF)');
}

// ---
// The annotation helper from the Grafana section, reduced to a point in time.
function annotate(text) {
  http.post(
    `${__ENV.GRAFANA_URL || 'http://localhost:3000'}/api/annotations`,
    JSON.stringify({ time: Date.now(), tags: ['k6', `testid:${testId()}`, 'incident'], text: `${testId()}: ${text}` }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'grafana annotation' } },
  );
}

// ---
// Safety net. If the run is stopped during the incident, the "OFF" above
// never happens. teardown() still runs, so switch it off here as well.
// Switching a fault off twice does no harm.
export function teardown() {
  setFault('slow_supplier', false);
  console.log(`target was ${BASE_URL}; fault slow_supplier is OFF`);
}
