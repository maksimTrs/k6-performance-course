// N+1 queries
// Symptom: the product list is slower than it should be and the database is busy,
//          but no single query is slow.
// Round:   bash ../run_lab.sh 01_n_plus_one.js n_plus_one
// By hand: bash ../fault.sh on n_plus_one ; k6 run 01_n_plus_one.js ; bash ../evidence.sh n_plus_one
// Evidence trail:
//   1. k6: the big page (100 rows) gets much slower, the small page (5 rows) hardly changes
//   2. Grafana > Database (Postgres) > "Top statements by calls per second":
//      the reviews query runs about 100 times for every big product-list request
//   3. Grafana > Explore > Tempo: one trace of GET /api/products of the big page has 101 SELECT spans
// Fix: one JOIN instead of a query per row (here: switch the fault off).

// --- keep
// Imports and the lab helpers (base URL, random number, the open-model scenario).
import http from 'k6/http';
import { check } from 'k6';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// The same load before and after the fix, so the two runs can be compared.
// 300 list requests per second in total is below what this endpoint can do
// when it is healthy. We are not looking for the limit, we are looking for waste.
const RATE = Number(__ENV.RATE || 300);
const DURATION = __ENV.DURATION || '30s';

// ---
// Two scenarios that differ in ONE thing: the page size. N+1 means
// "1 query for the list + N queries, one per row". With 5 rows that is 6
// queries, with 100 rows it is 101. If the slowdown grows with the page size,
// you have found an N+1 before you have opened a single dashboard.
export const options = {
  scenarios: {
    small_page: Object.assign(steady(RATE / 2, DURATION, 200), { env: { SIZE: '5' }, tags: { size: '5' } }),
    big_page: Object.assign(steady(RATE / 2, DURATION, 200), { env: { SIZE: '100' }, tags: { size: '100' } }),
  },
  // ---
  // The promise for this endpoint: a page in under 8 ms for 95 percent of
  // requests, whatever its size. A tag filter gives each page size its own
  // line in the summary. With the fault, only the big page fails.
  thresholds: {
    'http_req_duration{size:5}': ['p(95)<8'],
    'http_req_duration{size:100}': ['p(95)<8'],
    http_req_failed: ['rate<0.01'],
    dropped_iterations: ['count<100'],
  },
};

// ---
// The request. The scenario's env decides the page size; everything else is
// identical. This is why bugs like this appear "only in production":
// test data with five rows per page hides them.
export default function () {
  const size = Number(__ENV.SIZE);
  const res = http.get(`${BASE}/api/products?page=${rnd(1, 100)}&size=${size}`, {
    tags: { name: 'GET /api/products' },
  });
  // ---
  // Check the body, not only the status: a fast answer with an empty page
  // would look like an improvement.
  check(res, {
    'status is 200': (r) => r.status === 200,
    'the page is full': (r) => r.status === 200 && r.json('items').length === size,
  });
}
