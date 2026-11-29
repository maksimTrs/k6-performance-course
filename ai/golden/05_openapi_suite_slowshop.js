// Lesson 23.5  The same prompt pointed at SlowShop's OpenAPI (ai/samples/slowshop-openapi.json,
// fetched from http://localhost:8081/v3/api-docs). Contract pass, then a small buy journey.
//   k6 run ai/golden/05_openapi_suite_slowshop.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.SHOP_URL || 'http://localhost:8081';
const PASSWORD = __ENV.SHOP_PASSWORD || 'Passw0rd!'; // seeded demo password, the same for every seeded user

export const options = {
  scenarios: {
    contract: { executor: 'shared-iterations', vus: 1, iterations: 1, exec: 'contract' },
    buy: { executor: 'constant-vus', vus: 5, duration: '15s', startTime: '5s', exec: 'buy' },
  },
  thresholds: {
    'checks{scenario:contract}': ['rate==1'],
    'checks{scenario:buy}': ['rate>0.99'],
    'http_req_failed{scenario:buy}': ['rate<0.01'],
    'http_req_duration{scenario:buy}': ['p(95)<800'],
  },
};

function call(method, template, { path = {}, query = '', body, token, expect = 200 } = {}) {
  const url = BASE_URL + template.replace(/\{(\w+)\}/g, (_, key) => path[key]) + query;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = http.request(method, url, body ? JSON.stringify(body) : null, {
    headers,
    tags: { name: `${method} ${template}` },
    responseCallback: http.expectedStatuses(expect),
  });
  check(res, { [`${method} ${template} -> ${expect}`]: (r) => r.status === expect });
  return res;
}

// Seeded users are user1..user50000. One per VU, offset so we do not collide with other tests' low numbers.
function login() {
  const email = `user${20000 + exec.vu.idInTest}@example.test`;
  const res = call('POST', '/api/auth/login', { body: { email, password: PASSWORD } });
  return res.status === 200 ? res.json('token') : null;
}

export function contract() {
  group('public', () => {
    call('GET', '/health');
    const list = call('GET', '/api/products', { query: '?page=1&size=5' });
    check(list, { 'products: 5 items and a total': (r) => r.json('items').length === 5 && r.json('total') > 0 });
    call('GET', '/api/products/{id}', { path: { id: 1 } });
    call('GET', '/api/products/{id}/recommendations', { path: { id: 1 } });
  });
  group('security', () => {
    // The spec declares a bearer scheme; the cart must refuse a call without it.
    call('GET', '/api/cart', { expect: 401 });
  });
  const token = login();
  if (!token) return;
  group('cart and order', () => {
    call('POST', '/api/cart/items', { body: { productId: 2, qty: 1 }, token, expect: 201 });
    call('GET', '/api/cart', { token });
    call('DELETE', '/api/cart/items/{productId}', { path: { productId: 2 }, token, expect: 204 });
    call('POST', '/api/cart/items', { body: { productId: 3, qty: 2 }, token, expect: 201 });
    const order = call('POST', '/api/orders', { body: {}, token, expect: 201 });
    call('GET', '/api/orders/{id}', { path: { id: order.json('id') }, token });
    call('GET', '/api/orders', { query: '?page=1', token });
  });
  // Left out on purpose: /admin/* (changes the server for everyone), /api/reports/top-products
  // (a heavy query that belongs in its own test), POST /api/users (creates permanent data).
}

export function buy() {
  const token = login();
  if (!token) return;
  const productId = 1 + Math.floor(Math.random() * 1000);
  call('GET', '/api/products/{id}', { path: { id: productId } });
  sleep(1 + Math.random());
  call('POST', '/api/cart/items', { body: { productId, qty: 1 }, token, expect: 201 });
  sleep(1);
  const order = call('POST', '/api/orders', { body: {}, token, expect: 201 });
  if (order.status === 201) call('GET', '/api/orders/{id}', { path: { id: order.json('id') }, token });
  sleep(1);
}
