// Connection pool exhaustion
// Symptom: a FAST endpoint becomes slow or answers 503, while the database is nearly idle.
// Round:   bash ../run_lab.sh 03_pool_exhaustion.js small_pool
// Evidence trail:
//   1. k6: "GET /api/products" (cheap) gets slow; errors are 503, not 500
//   2. Grafana > SlowShop service > "Database connection pool (HikariCP)":
//      active = max, pending > 0, "Connection timeouts per second" > 0
//   3. actuator: hikaricp_connections_pending, hikaricp_connections_timeout_total
//   4. app log: "Connection is not available, request timed out after 3000ms"
// Fix: a pool sized for the workload (here 20 instead of 3) AND shorter slow queries.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// Two scenarios, because the lesson is about one endpoint hurting another.
// "reports" is a slow query that holds a database connection for about a
// third of a second. "products" is cheap. They share one connection pool.
export const options = {
  scenarios: {
    reports: Object.assign(steady(Number(__ENV.REPORT_RATE || 12), __ENV.DURATION || '30s', 60), { exec: 'report' }),
    products: Object.assign(steady(Number(__ENV.RATE || 60), __ENV.DURATION || '30s', 300), { exec: 'products' }),
  },
  // ---
  // The promise is about the cheap endpoint only. Reports may be slow.
  // Tag-filtered thresholds keep the slow report from hiding the result.
  thresholds: {
    'http_req_duration{name:GET /api/products}': ['p(95)<100'],
    'http_req_failed{name:GET /api/products}': ['rate<0.01'],
  },
};

// ---
// fresh=true skips the cache: every report runs the heavy query and holds a
// database connection while it runs, like a nightly job asking for new numbers.
export function report() {
  http.get(`${BASE}/api/reports/top-products?days=${rnd(1, 365)}&fresh=true`, {
    tags: { name: 'GET /api/reports/top-products' }, timeout: '10s',
  });
}

// ---
// The victim. When the pool is empty this request waits up to 3 seconds for
// a connection and then fails with 503. We record which status we got,
// because "503 after 3 s" is the fingerprint of a pool timeout.
export function products() {
  const res = http.get(`${BASE}/api/products?page=${rnd(1, 100)}`, {
    tags: { name: 'GET /api/products' },
  });
  check(res, {
    'status is 200': (r) => r.status === 200,
    'not a 503 from the pool': (r) => r.status !== 503,
  });
}
