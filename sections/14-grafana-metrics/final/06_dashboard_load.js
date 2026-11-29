// Building the k6 dashboard: rate, errors, percentiles by scenario
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=dash-demo 06_dashboard_load.js
// While it runs, build the panels in Grafana from 06_dashboard_queries.md.
// The finished dashboard is "k6 test run" in the folder "k6 course".
//
// A dashboard needs data with some SHAPE to be worth building: two
// scenarios, several request names, a ramp, a few errors, one slow call.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const AUTH = { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' };

// ---
// Two scenarios that behave differently, so "by scenario" has something
// to show. "browse" ramps virtual users up and down: a closed model.
// "order" starts 3 new orders per second no matter how slow they are:
// an open model. Their lines on the dashboard will not look alike.
export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      exec: 'browse',
      startVUs: 0,
      stages: [
        { duration: '20s', target: 8 },
        { duration: '40s', target: 8 },
        { duration: '20s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
    order: {
      executor: 'constant-arrival-rate',
      exec: 'order',
      rate: 3,
      timeUnit: '1s',
      duration: '80s',
      preAllocatedVUs: 6,
    },
  },
};

// ---
// The browse journey: three cheap reads, each with its own name tag so
// each gets its own line in "p95 by request name".
export function browse() {
  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  check(quotes, { 'quotes: 200': (r) => r.status === 200 });
  http.get(`${BASE_URL}/api/names`, { tags: { name: 'GET /api/names' } });
  http.get(`${BASE_URL}/api/adjectives`, { tags: { name: 'GET /api/adjectives' } });

  // ---
  // Something to find on the error panels. About 1 iteration in 20 asks
  // QuickPizza for a 500 on purpose. In a real test you do not plant
  // errors; here we need some so the panel is not an empty box.
  if (Math.random() < 0.05) {
    const bad = http.get(`${BASE_URL}/api/status/500`, { tags: { name: 'GET /api/status/500 (planted)' } });
    check(bad, { 'planted error: 200': (r) => r.status === 200 });
  }
  sleep(1);
}

// ---
// The order journey: one POST that does real work, and one call that is
// slow on purpose (300 ms), so the percentile panels have a clear
// "slowest request name" to point at.
export function order() {
  const pizza = http.post(
    `${BASE_URL}/api/pizza`,
    JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false }),
    { headers: AUTH, tags: { name: 'POST /api/pizza' } },
  );
  check(pizza, { 'pizza: 200': (r) => r.status === 200 });
  http.get(`${BASE_URL}/api/delay/0.3`, { tags: { name: 'GET /api/delay (slow on purpose)' } });
}
