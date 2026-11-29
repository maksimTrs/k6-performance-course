// Assignment 16: a mixed workload that touches every endpoint a fault can hide behind.
//   k6 run assignments/mixed_probe.js
// Read the THRESHOLDS block: the request name that fails is your first clue.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, JSON_HEADERS, rnd, loginUsers, authFor, steady } from '../final/lib/lab.js';

// 429 is counted separately, so a rate limiter does not look like a crash.
http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 429));

const D = __ENV.DURATION || '60s';
const s = (rate, exec, maxVUs) => Object.assign(steady(rate, D, maxVUs), { exec });
export const options = {
  scenarios: {
    list: s(30, 'list', 200),
    product: s(30, 'product', 200),
    recommendations: s(10, 'recommendations', 100),
    orders: s(20, 'orders', 200),
    checkout: s(30, 'checkout', 150),
    report: s(20, 'report', 200),
    reports_uncached: s(3, 'reportUncached', 60),
  },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    'http_req_duration{name:GET /api/products}': ['p(95)<100'],
    'http_req_duration{name:GET /api/products/:id}': ['p(95)<100'],
    'http_req_duration{name:GET /api/products/:id/recommendations}': ['p(95)<300'],
    'http_req_duration{name:GET /api/orders}': ['p(95)<100'],
    'http_req_duration{name:POST /api/orders}': ['p(95)<200'],
    'http_req_duration{name:GET /api/reports/top-products}': ['p(95)<200'],
    'checks{check:not rate limited}': ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    dropped_iterations: ['count<50'],
  },
};

export function setup() {
  return { tokens: loginUsers(100, 4000) };
}

function get(path, name, headers) {
  const res = http.get(`${BASE}${path}`, { headers, tags: { name }, timeout: '5s' });
  check(res, { 'not rate limited': (r) => r.status !== 429 });
  check(res, { 'status is 200': (r) => r.status === 200 || r.status === 429 });
  return res;
}

export function list() { get(`/api/products?page=${rnd(1, 100)}&size=50`, 'GET /api/products'); }
export function product() { get(`/api/products/${rnd(1, 10000)}`, 'GET /api/products/:id'); }
export function recommendations() { get(`/api/products/${rnd(1, 10000)}/recommendations`, 'GET /api/products/:id/recommendations'); }
export function orders(data) { get('/api/orders?page=1', 'GET /api/orders', authFor(data.tokens, __VU)); }
export function report() { get('/api/reports/top-products?days=30', 'GET /api/reports/top-products'); }
export function reportUncached() { get(`/api/reports/top-products?days=${rnd(40, 365)}`, 'GET /api/reports/top-products (uncached)'); }
export function checkout(data) {
  const headers = Object.assign({}, JSON_HEADERS, authFor(data.tokens, __VU));
  http.post(`${BASE}/api/cart/items`, JSON.stringify({ productId: rnd(1, 10000), qty: 1 }), { headers, tags: { name: 'POST /api/cart/items' } });
  const res = http.post(`${BASE}/api/orders`, '{}', { headers, tags: { name: 'POST /api/orders' }, timeout: '5s' });
  check(res, { 'not rate limited': (r) => r.status !== 429 });
}
