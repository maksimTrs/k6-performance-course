// Mistake 5  No correlation (FIXED). Target: SlowShop.
// Every dynamic value is read from the response that created it.
//   k6 run m5_no_correlation_fixed.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.SHOP_URL || 'http://localhost:8081';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 2, iterations: 4, thresholds: { checks: ['rate>0.99'] } };

export default function () {
  // ---
  // Correlation step 1: keep the login response and take the token out of it.
  // res.json('token') reads one field; it returns undefined if the field is missing.
  const user = { email: `user${100 + __VU}@example.test`, password: __ENV.SHOP_PASSWORD || 'Passw0rd!' };
  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify(user), {
    headers: JSON_HEADERS,
    tags: { name: 'POST /api/auth/login' },
  });
  const token = login.status === 200 ? login.json('token') : null;

  // ---
  // Guard: no token means the rest of the journey cannot work. Fail one check and
  // stop this iteration, instead of sending three requests that we know are broken.
  if (!check(login, { 'login gave a token': () => Boolean(token) })) return;
  sleep(0.5);
  const auth = { headers: { ...JSON_HEADERS, Authorization: `Bearer ${token}` } };

  // ---
  // The journey creates an order: put one product in the cart, then check out.
  const cart = http.post(`${BASE_URL}/api/cart/items`, JSON.stringify({ productId: 1, qty: 1 }), {
    ...auth,
    tags: { name: 'POST /api/cart/items' },
  });
  check(cart, { 'add to cart 201': (r) => r.status === 201 });
  const checkout = http.post(`${BASE_URL}/api/orders`, '{}', { ...auth, tags: { name: 'POST /api/orders' } });
  if (!check(checkout, { 'checkout 201': (r) => r.status === 201 })) return;

  // ---
  // Correlation step 2: the order id comes from the checkout response.
  // The name tag is the route, so the id does not create a new metric series (mistake 8).
  const order = http.get(`${BASE_URL}/api/orders/${checkout.json('id')}`, {
    ...auth,
    tags: { name: 'GET /api/orders/{id}' },
  });
  check(order, { 'order 200': (r) => r.status === 200 });
}
