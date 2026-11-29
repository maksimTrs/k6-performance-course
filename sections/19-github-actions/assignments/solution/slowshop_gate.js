// Section 19 assignment - solution: the SlowShop performance gate.
//
//   SHOP_PASSWORD='Passw0rd!' k6 run sections/19-github-actions/assignments/solution/slowshop_gate.js
//
// Target: SlowShop on http://localhost:8081 (local only).

import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { buildReport } from '../../../../ci/tests/lib/report.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';
const PASSWORD = __ENV.SHOP_PASSWORD;
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// P95_LIST_MS exists so the lesson can show a red gate without switching on a fault
// on a shared SlowShop: -e P95_LIST_MS=1
const P95_LIST_MS = Number(__ENV.P95_LIST_MS || 300);

export const options = {
  vus: Number(__ENV.VUS || 5),
  duration: __ENV.DURATION || '20s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    'http_req_duration{name:product_list}': [`p(95)<${P95_LIST_MS}`],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  // Fail before any load when the secret is missing. Never print it.
  if (!PASSWORD) throw new Error('SHOP_PASSWORD is not set (CI secret).');
  const health = http.get(`${BASE_URL}/health`);
  if (health.status !== 200) throw new Error(`SlowShop is not healthy: ${health.status}`);
}

// One token per VU, kept between iterations.
let token = null;

function login() {
  // 50,000 seeded users: user1 .. user50000. Each VU takes its own.
  const email = `user${exec.vu.idInTest}@example.test`;
  const res = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password: PASSWORD }), {
    headers: JSON_HEADERS,
    tags: { name: 'login' },
  });
  check(res, { 'login is 200': (r) => r.status === 200 });
  return res.status === 200 ? res.json('token') : null;
}

export default function () {
  const list = http.get(`${BASE_URL}/api/products?page=1&size=20`, { tags: { name: 'product_list' } });
  const listOk = check(list, {
    'product list is 200': (r) => r.status === 200,
    'product list has items': (r) => r.status === 200 && r.json('items').length > 0,
  });
  if (!listOk) return;

  const items = list.json('items');
  const product = items[Math.floor(Math.random() * items.length)];

  const detail = http.get(`${BASE_URL}/api/products/${product.id}`, { tags: { name: 'product_detail' } });
  check(detail, { 'product detail is 200': (r) => r.status === 200 });

  if (!token) token = login();
  if (!token) return;
  const auth = { headers: { ...JSON_HEADERS, Authorization: `Bearer ${token}` } };

  const add = http.post(`${BASE_URL}/api/cart/items`, JSON.stringify({ productId: product.id, qty: 1 }), {
    ...auth,
    tags: { name: 'cart_add' },
  });
  check(add, { 'cart add is 201': (r) => r.status === 201 });

  const cart = http.get(`${BASE_URL}/api/cart`, { ...auth, tags: { name: 'cart_get' } });
  check(cart, { 'cart is 200': (r) => r.status === 200 });

  // Leave the cart as we found it, so runs do not build up huge carts.
  http.del(`${BASE_URL}/api/cart/items/${product.id}`, null, { ...auth, tags: { name: 'cart_remove' } });

  sleep(0.5);
}

export function handleSummary(data) {
  return buildReport(data, { name: 'slowshop-gate' });
}
