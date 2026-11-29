// Baggage: labelling profiles by scenario
// Run:
//   docker compose -p qp-profiled -f 09_quickpizza_profiled.compose.yaml up -d
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=baggage-demo-1 09_baggage_profiles.js
// Then: Grafana > Explore > Pyroscope > service quickpizza > process_cpu,
//       group by k6_scenario. Or:  python3 09_profile_by_label.py quickpizza k6_scenario 3m
//
// One flame graph for the whole server mixes everybody's work. During a
// test with two scenarios you want two flame graphs: what did "order"
// cost, what did "browse" cost. The server cannot know which scenario a
// request belongs to, unless the request says so. Baggage says so.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

// The profiled QuickPizza from 09_quickpizza_profiled.compose.yaml.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3353';
const AUTH = { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' };

// ---
// Two scenarios with very different work. "order" asks for pizza
// recommendations: real computing on the server. "browse" reads small
// lists: almost free. Same number of users in each, so any difference
// in the profile comes from the work, not from the load.
export const options = {
  scenarios: {
    order: { executor: 'constant-vus', exec: 'order', vus: 8, duration: '60s' },
    browse: { executor: 'constant-vus', exec: 'browse', vus: 8, duration: '60s' },
  },
};

// ---
// The baggage header. Each entry is key=value, entries joined by commas.
// The keys are a convention the server side expects: QuickPizza (through
// the Pyroscope Go SDK) turns every key that starts with "k6." into a
// profile label, with the dot changed to an underscore:
//   k6.test_run_id -> k6_test_run_id     k6.scenario -> k6_scenario
//   k6.name        -> k6_name
// Keep the values few: each new value is a new series in Pyroscope.
// The request NAME goes in, never the raw URL with ids in it.
function baggageFor(name) {
  const testid = exec.test.options.tags.testid || 'no-testid';
  return `k6.test_run_id=${testid},k6.scenario=${exec.scenario.name},k6.name=${encodeURIComponent(name)}`;
}

// ---
// One small wrapper so no request forgets the header.
function tagged(name, extraHeaders) {
  return { headers: Object.assign({ baggage: baggageFor(name) }, extraHeaders || {}), tags: { name } };
}

export function order() {
  const res = http.post(
    `${BASE_URL}/api/pizza`,
    JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false }),
    tagged('POST /api/pizza', AUTH),
  );
  check(res, { 'pizza 200': (r) => r.status === 200 });
  sleep(0.05);
}

export function browse() {
  check(http.get(`${BASE_URL}/api/quotes`, tagged('GET /api/quotes')), { 'quotes 200': (r) => r.status === 200 });
  check(http.get(`${BASE_URL}/api/names`, tagged('GET /api/names')), { 'names 200': (r) => r.status === 200 });
  sleep(0.05);
}

// ---
// The library version of this lesson is jslib "http-instrumentation-pyroscope":
//   import pyroscope from 'https://jslib.k6.io/http-instrumentation-pyroscope/1.0.1/index.js';
//   pyroscope.instrumentHTTP();
// It adds the same three keys to every http call. Its test_run_id comes
// from Grafana Cloud k6, so on a local run that key is "undefined";
// writing the header ourselves lets us put our own testid there.
//
// SlowShop is Java. The Java agents have no switch for "baggage to
// profile labels" (checked: pyroscope-java 2.9.2, otel-profiling-java
// 2.1.4). With no code they give a span_name label, but its value is the
// span's name at the moment the request starts, which is only the HTTP
// method: "GET" or "POST". Good for a rough split, not for scenarios:
//   python3 09_profile_by_label.py slowshop span_name 5m
// To get k6_scenario on a Java profile the app needs a few lines of its
// own: a filter that reads the baggage and wraps the request in
// Pyroscope.LabelsWrapper.run(new LabelsSet("k6_scenario", value), ...).
