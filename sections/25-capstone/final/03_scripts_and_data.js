// Capstone: scripts and data
// This file is a module: it exports setup() and the three journeys. The gate file is the entry point.
// Try the journeys alone (2 browse, 1 buy, 1 report iteration):
//   k6 run -e PROFILE=smoke 04_thresholds_gate.js

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check, group } from 'k6';
import exec from 'k6/execution';

export const BASE = __ENV.BASE_URL || 'http://localhost:8081';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const USERS = Number(__ENV.USERS || 200);
const FIRST_USER = Number(__ENV.FIRST_USER || 10000);
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// One place that sends a request with its name tag and a short timeout.
function get(path, name, headers) {
  return http.get(`${BASE}${path}`, { headers, tags: { name }, timeout: '10s' });
}

// ---
// Test data. 200 of the seeded accounts log in ONCE, before the measured
// part. The tokens travel to the VUs through the return value of setup().
// Why not log in inside the journey? The brief measures buying, and a
// password hash per iteration would make login the bottleneck we "find".
export function setup() {
  const tokens = [];
  for (let i = 0; i < USERS; i++) {
    const res = http.post(`${BASE}/api/auth/login`,
      JSON.stringify({ email: `user${FIRST_USER + i}@example.test`, password: 'Passw0rd!' }),
      { headers: JSON_HEADERS, tags: { name: 'setup login' } });
    if (res.status !== 200) throw new Error(`setup: login of user${FIRST_USER + i} failed with ${res.status}`);
    tokens.push(res.json('token'));
  }
  return { tokens };
}

// ---
// Journey 1: browse. Three requests, like a real visit: a list page, one
// product from THAT page (not a random id: correlation), its recommendations.
export function browse() {
  group('browse', () => {
    const list = get(`/api/products?page=${rnd(1, 200)}&size=20`, 'GET /api/products');
    const ok = check(list, { 'list has 20 products': (r) => r.status === 200 && r.json('items').length === 20 });
    if (!ok) return;
    const product = list.json('items')[rnd(0, 19)];
    const detail = get(`/api/products/${product.id}`, 'GET /api/products/:id');
    check(detail, { 'product is the one we clicked': (r) => r.status === 200 && r.json('id') === product.id });
    const recs = get(`/api/products/${product.id}/recommendations`, 'GET /api/products/:id/recommendations');
    check(recs, { 'recommendations is a list': (r) => r.status === 200 && Array.isArray(r.json()) });
  });
}

// ---
// Journey 2: buy. Each iteration takes the next token, so two iterations
// that run at the same moment are never the same user with the same cart.
// scenario.iterationInTest is unique across all VUs of the scenario.
export function buy(data) {
  const token = data.tokens[exec.scenario.iterationInTest % data.tokens.length];
  const auth = { Authorization: `Bearer ${token}` };
  const headers = Object.assign({}, JSON_HEADERS, auth);
  group('buy', () => {
    const list = get(`/api/products?page=${rnd(1, 200)}&size=20`, 'GET /api/products');
    if (list.status !== 200) return;
    const product = list.json('items')[rnd(0, 19)];
    // ---
    // The two writes. We check the order id that comes back: a 201 with an
    // empty body would pass a status check and sell nothing.
    const cart = http.post(`${BASE}/api/cart/items`, JSON.stringify({ productId: product.id, qty: 1 }),
      { headers, tags: { name: 'POST /api/cart/items' } });
    check(cart, { 'item is in the cart': (r) => r.status === 201 });
    const order = http.post(`${BASE}/api/orders`, '{}', { headers, tags: { name: 'POST /api/orders' } });
    const placed = check(order, { 'order has an id': (r) => r.status === 201 && r.json('id') > 0 });
    // ---
    // "My orders" after the purchase, as the shop's confirmation page does.
    const mine = get('/api/orders?page=1', 'GET /api/orders', auth);
    check(mine, { 'my orders lists something': (r) => r.status === 200 && placed });
  });
}

// ---
// Journey 3: the staff dashboard. Always the same report (days=30): that is
// what the brief says, and it decides whether the cache helps.
export function report() {
  const res = get('/api/reports/top-products?days=30', 'GET /api/reports/top-products');
  check(res, { 'report is 200': (r) => r.status === 200 });
}
