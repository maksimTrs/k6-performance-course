// k6 says everything is fine; the server says otherwise
// Run:  k6 run -o opentelemetry --tag testid=half-picture 01_half_the_picture.js
// Needs SlowShop on localhost:8081 and the observability stack up. The script switches a fault on
// for the run and off again at the end, so the shop has one hidden problem: "my orders" has no index.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

const SHOP = __ENV.SHOP_URL || 'http://localhost:8081';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const faultOn = (on) =>
  http.put(`${SHOP}/admin/faults/missing_index`, JSON.stringify({ enabled: on }), { headers: JSON_HEADERS });

// ---
// The run: twenty users, each asking for "my orders" again and again, for forty seconds.
// Two rules, the usual ones: fewer than one percent failed, and p95 under half a second.
export const options = {
  vus: 20,
  duration: '40s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

// ---
// Before the run: log in twenty users, and switch the hidden problem on.
export function setup() {
  const tokens = [];
  for (let i = 1; i <= 20; i++) {
    const res = http.post(`${SHOP}/api/auth/login`,
      JSON.stringify({ email: `user${1000 + i}@example.test`, password: 'Passw0rd!' }), { headers: JSON_HEADERS });
    tokens.push(res.json('token'));
  }
  faultOn(true);
  return { tokens };
}

// ---
// What every user does: open the order list, and check the answer.
export default function (data) {
  const auth = { Authorization: `Bearer ${data.tokens[(__VU - 1) % data.tokens.length]}` };
  const res = http.get(`${SHOP}/api/orders?page=1`, { headers: auth, tags: { name: 'orders' } });
  check(res, { 'orders: status 200': (r) => r.status === 200 });
}

// ---
// After the run: switch the problem off again.
export function teardown() {
  faultOn(false);
}
