// The missing index
// Symptom: "My orders" was instant in the test environment and is slow with real data.
// Round:   bash ../run_lab.sh 02_missing_index.js missing_index
// Evidence trail:
//   1. k6: p95 of "GET /api/orders" goes from a few ms to seconds; "GET /api/orders/:id" was fine
//      until the database ran out of CPU
//   2. Grafana > Host and containers > "CPU cores used, by container": Postgres, not the app
//   3. Grafana > Database (Postgres) > "Sequential scans per second, by table": orders
//   4. psql: EXPLAIN shows "Seq Scan on orders" (bash ../evidence.sh missing_index)
// Fix: CREATE INDEX idx_orders_user_id ON orders (user_id)   (here: switch the fault off).

// --- keep
// Imports and the lab helpers (login of seeded users, the open-model scenario).
import http from 'k6/http';
import { check } from 'k6';
import { BASE, loginUsers, authFor, steady } from './lib/lab.js';

// ---
// Orders belong to a user, so we need logged-in users. Log in ONCE in setup
// and pass the tokens to the VUs. Logging in inside the default function
// would test the login endpoint, not the orders endpoint.
export function setup() {
  return { tokens: loginUsers(50) };
}

// ---
// 100 iterations per second. An index lookup costs the database well under
// a millisecond. A full scan of every order costs one CPU core for tens of
// milliseconds, so the same load needs several cores, and then a queue forms.
const RATE = Number(__ENV.RATE || 100);
export const options = {
  scenarios: { orders: steady(RATE, __ENV.DURATION || '30s', 400) },
  thresholds: {
    'http_req_duration{name:GET /api/orders}': ['p(95)<25'],
    'http_req_duration{name:GET /api/orders/:id}': ['p(95)<25'],
    http_req_failed: ['rate<0.01'],
    // ---
    // Dropped iterations are requests k6 wanted to start but could not,
    // because all VUs were still waiting. It is the clearest sign that the
    // server cannot keep up with the arrival rate.
    dropped_iterations: ['count<10'],
  },
};

// ---
// Two requests against the SAME table. The list filters on user_id (the
// column that lost its index). The detail request filters on the primary
// key, which always has an index. Comparing the two names in the summary
// tells you it is not "the orders table is slow" but "this lookup is slow".
export default function (data) {
  const headers = authFor(data.tokens, __VU);
  const list = http.get(`${BASE}/api/orders?page=1`, { headers, tags: { name: 'GET /api/orders' }, timeout: '10s' });
  const ok = check(list, { 'list is 200': (r) => r.status === 200 });
  // ---
  // Correlation: take a real order id from the list. An invented id would
  // give 404s and measure nothing. Users without orders skip this step.
  const orders = ok ? list.json('items') : [];
  if (orders.length === 0) return;
  const detail = http.get(`${BASE}/api/orders/${orders[0].id}`, { headers, tags: { name: 'GET /api/orders/:id' }, timeout: '10s' });
  check(detail, { 'detail is the order we asked for': (r) => r.status === 200 && r.json('id') === orders[0].id });
}
