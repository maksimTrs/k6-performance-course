// Worksheet solution: the workload model for SlowShop, as a k6 script.
// Every number here comes from worksheet_solution.md. Nothing is typed by feel.
// Target: SlowShop on http://localhost:8081
//
//   k6 run -e LOAD=0.1 -e SPEED=10 -e PEAK=20s -e RAMP=5s slowshop_workload.js    laptop size
//   k6 run slowshop_workload.js                                                   the real 40 minute test

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const BASE = __ENV.SLOWSHOP_URL || 'http://localhost:8081';
const LOAD = Number(__ENV.LOAD || 1);
const SPEED = Number(__ENV.SPEED || 1);
const RAMP = __ENV.RAMP || '5m';
const PEAK = __ENV.PEAK || '30m';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// The model from the worksheet: sessions per minute at the sale peak,
// and how many VUs each kind of session needs (Little's law plus 30 %).
const MODEL = {
  browse: { perMinute: 420, vus: 195 },
  search: { perMinute: 108, vus: 51 },
  buy: { perMinute: 60, vus: 38 },
  report: { perMinute: 12, vus: 2 },
};

// ---
// One scenario per kind of session. Open model, same shape for all:
// ramp up, hold the peak, ramp down. LOAD scales the rate and the VUs
// together, so a small run keeps the same mix. SPEED shortens think time,
// so the VU need drops by the same factor.
function scenario(kind) {
  const rate = Math.max(1, Math.round(MODEL[kind].perMinute * LOAD));
  const vus = Math.max(2, Math.ceil((MODEL[kind].vus * LOAD) / SPEED));
  return {
    executor: 'ramping-arrival-rate',
    startRate: 0,
    timeUnit: '1m',
    stages: [
      { duration: RAMP, target: rate },
      { duration: PEAK, target: rate },
      { duration: RAMP, target: 0 },
    ],
    preAllocatedVUs: vus,
    maxVUs: vus * 2,
    exec: kind,
  };
}

// ---
// The gate from part 4, plus one line per scenario so the summary shows the mix.
export const options = {
  scenarios: {
    browse: scenario('browse'),
    search: scenario('search'),
    buy: scenario('buy'),
    report: scenario('report'),
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{scenario:buy}': ['p(95)<500'],
    dropped_iterations: ['count==0'],
    'iterations{scenario:browse}': [],
    'iterations{scenario:search}': [],
    'iterations{scenario:buy}': [],
    'iterations{scenario:report}': [],
  },
};

// --- keep
// Think time: around 7 s like the real sessions, spread between 3.5 and 10.5 s.
function think() {
  sleep((3.5 + Math.random() * 7) / SPEED);
}

function randomProductId() {
  return 1 + Math.floor(Math.random() * 10000);
}

// Product pages share one name tag, or every id would be its own time series (lesson 7.9).
function productPage(id) {
  return http.get(`${BASE}/api/products/${id}`, { tags: { name: 'GET /api/products/:id' } });
}

// ---
// browse: list, two product pages, recommendations.
export function browse() {
  http.get(`${BASE}/api/products?page=${Math.floor(Math.random() * 50)}&size=20`, { tags: { name: 'GET /api/products' } });
  think();
  const id = randomProductId();
  productPage(id);
  think();
  productPage(randomProductId());
  think();
  http.get(`${BASE}/api/products/${id}/recommendations`, { tags: { name: 'GET /api/products/:id/recommendations' } });
}

// ---
// A logged-in user. Each VU logs in as a different seeded user, once per session.
function login() {
  const n = 1 + ((exec.vu.idInTest * 7919 + exec.vu.iterationInScenario) % 50000);
  const res = http.post(`${BASE}/api/auth/login`, JSON.stringify({ email: `user${n}@example.test`, password: 'Passw0rd!' }), {
    headers: JSON_HEADERS,
  });
  check(res, { 'logged in': (r) => r.status === 200 });
  return { headers: { ...JSON_HEADERS, Authorization: `Bearer ${res.json('token')}` } };
}

// ---
// search: search, product page, add to cart, look at the cart, leave.
export function search() {
  const auth = login();
  http.get(`${BASE}/api/products?q=lamp&size=20`, { tags: { name: 'GET /api/products?q' } });
  think();
  const id = randomProductId();
  productPage(id);
  think();
  http.post(`${BASE}/api/cart/items`, JSON.stringify({ productId: id, qty: 1 }), auth);
  think();
  http.get(`${BASE}/api/cart`, auth);
}

// ---
// buy: login, product page, add to cart, checkout, look at the order.
export function buy() {
  const auth = login();
  think();
  const id = randomProductId();
  productPage(id);
  think();
  http.post(`${BASE}/api/cart/items`, JSON.stringify({ productId: id, qty: 1 }), auth);
  think();
  const order = http.post(`${BASE}/api/orders`, JSON.stringify({}), auth);
  check(order, { 'order created': (r) => r.status === 201 });
  think();
  http.get(`${BASE}/api/orders/${order.json('id')}`, { ...auth, tags: { name: 'GET /api/orders/:id' } });
}

// ---
// report: one heavy query. Rare, but it competes with everybody for the database.
export function report() {
  http.get(`${BASE}/api/reports/top-products?days=7`);
}
