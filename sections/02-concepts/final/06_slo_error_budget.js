// Demo: a service level objective as k6 thresholds, and the error budget from a real run
// Run:  k6 run -o opentelemetry --tag testid=slo-healthy 06_slo_error_budget.js
// Then switch the supplier fault on and run again with --tag testid=slo-faulty.
// SlowShop on port 8081 is the shop under test.

// --- keep
// Imports and settings. They are already in the start file.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';

// ---
// The objective, written as two rules. Both are checked while the test runs.
//   99% of requests answered in under 300 ms  ->  p(99) < 300
//   at most 1% of requests may fail           ->  rate < 0.01
// Those two lines ARE the objective. The one percent that may go wrong
// is the error budget.
export const options = {
  vus: 10,
  duration: '40s',
  thresholds: {
    http_req_duration: ['p(99)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

// ---
// One visit to the shop: the product list, one product page, and every
// tenth visit also asks for recommendations. Recommendations call a
// supplier service, which is where the fault will hit later.
export default function () {
  http.get(`${BASE_URL}/api/products?page=1&size=20`);
  const id = 1 + Math.floor(Math.random() * 10000);
  http.get(`${BASE_URL}/api/products/${id}`, { tags: { name: 'GET /api/products/{id}' } });
  if (__ITER % 10 === 0) {
    http.get(`${BASE_URL}/api/products/${id}/recommendations`, {
      tags: { name: 'GET /api/products/{id}/recommendations' },
    });
  }
  sleep(0.5);
}
