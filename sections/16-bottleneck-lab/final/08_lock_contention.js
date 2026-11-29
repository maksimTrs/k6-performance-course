// Lock contention
// Symptom: checkout does not get faster with more CPU or more threads; throughput has a ceiling.
// Round:   bash ../run_lab.sh 08_lock_contention.js lock_contention
// Evidence trail:
//   1. k6: "POST /api/orders" p95 climbs, iterations per second stop at about 25
//   2. Grafana > SlowShop service > "Threads by state": many BLOCKED threads, CPU low
//   3. thread dump: "waiting to lock <...>" in StockService
//   4. Pyroscope > slowshop > lock profile: the synchronized block as the widest frame
// The arithmetic: one lock held 40 ms = at most 25 checkouts per second for the whole JVM.
// Fix: lock per product row in the database, not one lock for everything (here: fault off).

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, JSON_HEADERS, rnd, loginUsers, authFor, steady } from './lib/lab.js';

// ---
// Each VU is its own user with its own cart, so the users do not block each
// other on DATA. If they still wait for each other, the lock is in the code.
export function setup() {
  return { tokens: loginUsers(100, 3000) };
}

// ---
// 35 checkouts per second: above the 25 the lock allows, far below what the
// machine can do. One iteration is two requests: add to cart, then pay.
const RATE = Number(__ENV.RATE || 35);
export const options = {
  scenarios: { checkout: steady(RATE, __ENV.DURATION || '30s', 100) },
  thresholds: {
    'http_req_duration{name:POST /api/orders}': ['p(95)<150'],
    http_req_failed: ['rate<0.01'],
    dropped_iterations: ['count<10'],
  },
};

export default function (data) {
  const headers = Object.assign({}, JSON_HEADERS, authFor(data.tokens, __VU));
  // ---
  // Step 1 is not under the lock. Its response time stays flat while step 2
  // gets slower. Comparing the two request names in the summary points
  // straight at the checkout.
  const cart = http.post(`${BASE}/api/cart/items`, JSON.stringify({ productId: rnd(1, 10000), qty: 1 }), {
    headers, tags: { name: 'POST /api/cart/items' },
  });
  // ---
  // Step 2 takes the lock. A write test changes data: stock goes down and
  // orders are created. POST /admin/reset puts the data back after the lab.
  const order = http.post(`${BASE}/api/orders`, '{}', { headers, tags: { name: 'POST /api/orders' } });
  check(cart, { 'item added': (r) => r.status === 201 });
  check(order, { 'order created': (r) => r.status === 201 });
}
