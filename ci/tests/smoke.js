// Smoke test used by every pipeline in this course.
// Target: QuickPizza (local). One VU walks the three calls a visitor makes.
//
//   k6 run ci/tests/smoke.js
//   k6 run -e BASE_URL=http://localhost:3333 ci/tests/smoke.js
//   k6 run -e INJECT_DELAY=0.8 ci/tests/smoke.js      # prove the gate: p95 breaks, exit code 99
//
// INJECT_DELAY adds one call to QuickPizza's /api/delay/<seconds> endpoint per
// iteration. It stands in for "a commit that made the app slow", so a lesson can
// show a red pipeline without breaking the app.

import http from 'k6/http';
import { check, sleep } from 'k6';
import { buildReport } from './lib/report.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';
const INJECT_DELAY = __ENV.INJECT_DELAY || '';

export const options = {
  vus: Number(__ENV.VUS || 2),
  duration: __ENV.DURATION || '15s',
  thresholds: {
    // The gate. These three lines decide the exit code, and the exit code decides the pipeline.
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const home = http.get(`${BASE_URL}/`, { tags: { name: 'home' } });
  check(home, { 'home is 200': (r) => r.status === 200 });

  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
  check(quotes, { 'quotes is 200': (r) => r.status === 200 });

  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxNumberOfToppings: 4 }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
    tags: { name: 'pizza' },
  });
  check(pizza, {
    'pizza is 200': (r) => r.status === 200,
    'pizza has a name': (r) => r.status === 200 && r.json('pizza.name') !== '',
  });

  if (INJECT_DELAY) {
    http.get(`${BASE_URL}/api/delay/${INJECT_DELAY}`, { tags: { name: 'injected_delay' } });
  }

  sleep(0.5);
}

export function handleSummary(data) {
  return buildReport(data, { name: __ENV.TEST_NAME || 'smoke' });
}
