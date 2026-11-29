// Shared workload for the reports section. Every lesson in this section needs "a run to report on",
// so the journey lives here once and the lesson files add only the reporting part.
// Not typed on camera.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check, group, sleep } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// Knobs, all optional:
//   VUS=5 DURATION=20s      size of the run (kept small: the box is shared)
//   CHECKOUT_DELAY=0.10     seconds the "checkout" call takes. Raise it to fake a slower build.
//   ERROR_EVERY=0           every Nth iteration asks for a 503, to have errors to report on
const VUS = Number(__ENV.VUS || 5);
const DURATION = __ENV.DURATION || '20s';
const CHECKOUT_DELAY = __ENV.CHECKOUT_DELAY || '0.10';
const ERROR_EVERY = Number(__ENV.ERROR_EVERY || 0);

export function buildOptions(extra = {}) {
  return {
    scenarios: {
      shoppers: {
        executor: 'ramping-vus',
        startVUs: 1,
        stages: [
          { duration: '3s', target: VUS },
          { duration: DURATION, target: VUS },
          { duration: '2s', target: 0 },
        ],
        gracefulRampDown: '2s',
      },
    },
    thresholds: {
      http_req_failed: ['rate<0.01'],
      http_req_duration: ['p(95)<400'],
      'http_req_duration{name:quotes}': ['p(95)<100'],
      'http_req_duration{name:pizza}': ['p(95)<300'],
      'http_req_duration{name:checkout}': ['p(95)<250'],
      checks: ['rate>0.99'],
    },
    ...extra,
  };
}

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  Authorization: 'token abcdef0123456789',
};

// One shopper: browse (fast), ask for a pizza (medium), check out (slow, tunable).
export function journey() {
  group('browse', () => {
    const res = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
    check(res, { 'quotes: status 200': (r) => r.status === 200 });
  });

  group('order', () => {
    const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxCaloriesPerSlice: 1000 }), {
      headers: JSON_HEADERS,
      tags: { name: 'pizza' },
    });
    check(res, {
      'pizza: status 200': (r) => r.status === 200,
      'pizza: has a name': (r) => r.status === 200 && r.json('pizza.name') !== '',
    });
  });

  group('checkout', () => {
    const res = http.get(`${BASE_URL}/api/delay/${CHECKOUT_DELAY}`, { tags: { name: 'checkout' } });
    check(res, { 'checkout: status 200': (r) => r.status === 200 });
    if (ERROR_EVERY > 0 && __ITER % ERROR_EVERY === 0) {
      const bad = http.get(`${BASE_URL}/api/status/503`, { tags: { name: 'checkout' } });
      check(bad, { 'checkout: status 200': (r) => r.status === 200 });
    }
  });

  sleep(0.5 + Math.random() * 0.5);
}
