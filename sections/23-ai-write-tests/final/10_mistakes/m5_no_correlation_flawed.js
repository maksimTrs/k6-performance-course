// Mistake 5  No correlation (FLAWED on purpose). Target: SlowShop, which has real sessions.
// The AI converted a recording and kept the recorded values.
// Run it: every cart call gets 401 and every order lookup gets 404.
//   k6 run m5_no_correlation_flawed.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.SHOP_URL || 'http://localhost:8081';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 2, iterations: 4, thresholds: { checks: ['rate>0.99'] } };

export default function () {
  // ---
  // The script logs in, like the recording did, and then ignores the answer.
  const user = { email: `user${100 + __VU}@example.test`, password: __ENV.SHOP_PASSWORD || 'Passw0rd!' };
  http.post(`${BASE_URL}/api/auth/login`, JSON.stringify(user), { headers: JSON_HEADERS });
  sleep(0.5);

  // ---
  // This token is the one from the recording. It belonged to that session, and
  // sessions end. The server gave THIS user a fresh token a moment ago and we threw it away.
  const recordedAuth = {
    headers: { ...JSON_HEADERS, Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.recorded-session.signature' },
  };
  const cart = http.post(`${BASE_URL}/api/cart/items`, JSON.stringify({ productId: 1, qty: 1 }), recordedAuth);
  check(cart, { 'add to cart 201': (r) => r.status === 201 });

  // ---
  // Same mistake with the id: order 200003 was the order made during the recording.
  // It belongs to the recorded user. For everyone else the API says 404.
  const order = http.get(`${BASE_URL}/api/orders/200003`, recordedAuth);
  check(order, { 'order 200': (r) => r.status === 200 });
}
