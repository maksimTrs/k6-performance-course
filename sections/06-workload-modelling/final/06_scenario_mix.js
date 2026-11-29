// Several scenarios in one test: browse, buy, admin, at real ratios
// Target: QuickPizza on http://localhost:3333
// The mix comes from "production": 80% browse, 15% buy, 5% admin.
//
//   k6 run 06_scenario_mix.js
//   k6 run -e TOTAL_PER_SECOND=20 06_scenario_mix.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// Start from ONE number, the total arrival rate, and the mix in percent.
// Then every scenario rate is calculated, never typed by hand.
// When the business says "plan for double", you change one number.
const TOTAL_PER_SECOND = Number(__ENV.TOTAL_PER_SECOND || 10);
const MIX = { browse: 0.8, buy: 0.15, admin: 0.05 };

// ---
// 5% of 10 per second is 0.5 per second, and `rate` must be a whole number.
// The fix: express every rate per MINUTE. 0.5 per second = 30 per minute.
// The common mistake is to round 0.5 up to 1 and double the admin traffic.
function perMinute(share) {
  return Math.round(TOTAL_PER_SECOND * share * 60);
}

// ---
// A small factory, so the three scenarios cannot drift apart.
// Each one is an open-model scenario with its own function (`exec`).
// VUs: rate per second x about 0.1 s per iteration, with generous headroom.
function scenario(name) {
  return {
    executor: 'constant-arrival-rate',
    rate: perMinute(MIX[name]),
    timeUnit: '1m',
    duration: '20s',
    preAllocatedVUs: Math.max(2, Math.ceil(TOTAL_PER_SECOND * MIX[name])),
    exec: name,
  };
}

// ---
// Three scenarios run at the same time. The `scenario` tag is added by k6,
// so we can set a different limit for each kind of user.
// Browsing must be fast. Buying may take longer. Admin is rare and can be slower.
export const options = {
  scenarios: { browse: scenario('browse'), buy: scenario('buy'), admin: scenario('admin') },
  thresholds: {
    'http_req_duration{scenario:browse}': ['p(95)<200'],
    'http_req_duration{scenario:buy}': ['p(95)<400'],
    'http_req_duration{scenario:admin}': ['p(95)<800'],
    'iterations{scenario:browse}': [],
    'iterations{scenario:buy}': [],
    'iterations{scenario:admin}': [],
    dropped_iterations: ['count==0'],
  },
};

// ---
// Browse: a visitor opens the page data and looks at one recommendation.
export function browse() {
  http.get(`${BASE}/api/quotes`);
  http.get(`${BASE}/api/doughs`, JSON_AUTH);
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({}), JSON_AUTH);
  check(res, { 'browse: got a pizza': (r) => r.status === 200 });
}

// ---
// Buy: get a recommendation, then rate it. Two requests that depend on each
// other, so the pizza id from the first one goes into the second.
export function buy() {
  const pizza = http.post(`${BASE}/api/pizza`, JSON.stringify({ mustBeVegetarian: true }), JSON_AUTH);
  const id = pizza.json('pizza.id');
  const rating = http.post(`${BASE}/api/ratings`, JSON.stringify({ stars: 5, pizza_id: id }), JSON_AUTH);
  check(rating, { 'buy: rating saved': (r) => r.status === 201 });
}

// ---
// Admin: log in as admin, then review the ratings. Rare, but it must be in
// the test: rare heavy requests are often the ones that hurt everyone else.
export function admin() {
  const login = http.post(`${BASE}/api/admin/login?user=admin&password=admin`);
  check(login, { 'admin: logged in': (r) => r.status === 200 && r.json('token') !== '' });
  http.get(`${BASE}/api/ratings`, JSON_AUTH);
}
