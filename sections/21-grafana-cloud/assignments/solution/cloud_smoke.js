// Section 21 assignment - solution.
//
//   k6 cloud run --local-execution cloud_smoke.js
//   k6 cloud run --local-execution -e INJECT_DELAY=0.8 cloud_smoke.js     # exit code 99
//
// Dry run without an account:  k6 run -e DURATION=10s cloud_smoke.js
// Target: QuickPizza on http://localhost:3333 (local only).

import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';

export const options = {
  vus: 5,
  duration: __ENV.DURATION || '1m',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
  cloud: {
    // Same name on every run, so the runs form one history.
    name: 'k6 course - assignment 21',
    ...(__ENV.K6_PROJECT_ID ? { projectID: Number(__ENV.K6_PROJECT_ID) } : {}),
  },
};

export default function () {
  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
  check(quotes, { 'quotes is 200': (r) => r.status === 200 });

  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxNumberOfToppings: 4 }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
    tags: { name: 'pizza' },
  });
  check(pizza, { 'pizza is 200': (r) => r.status === 200 });

  if (__ENV.INJECT_DELAY) {
    http.get(`${BASE_URL}/api/delay/${__ENV.INJECT_DELAY}`, { tags: { name: 'injected_delay' } });
  }
  sleep(1);
}
