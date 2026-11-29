// Assignment 8.2 solution: create a resource (a rating for a pizza we just ordered)
// Run: k6 run solution.js       or: k6 run -e STARS=5 solution.js
import http from 'k6/http';
import { check, sleep, fail } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const STARS = Number(__ENV.STARS || 4);
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  vus: 3,
  duration: '10s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
  },
};

// setup() runs once before the load starts. Logging in here keeps the login out of the
// measured flow: we want to test ordering and rating, not the login endpoint.
export function setup() {
  const creds = { username: `a82_${Date.now()}`, password: 'Pizza-123!' };
  const reg = http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });
  if (reg.status !== 201) fail(`register failed: ${reg.status} ${reg.body}`);
  const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
    headers: JSON_HEADERS,
  });
  if (login.status !== 200) fail(`login failed: ${login.status} ${login.body}`);
  // One shared token = every VU is the same user. Fine here. Wrong when the system keeps
  // per-user state that matters (carts, rate limits, caches): then give each VU its own user.
  return { token: login.json('token') };
}

export default function (data) {
  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${data.token}` } };

  const order = http.post(
    `${BASE_URL}/api/pizza`,
    JSON.stringify({ mustBeVegetarian: true }),
    auth,
  );
  if (
    !check(order, {
      'order is 200': (r) => r.status === 200,
      'pizza is vegetarian': (r) => r.json('vegetarian') === true,
    })
  ) {
    fail(`order failed: ${order.status}`);
  }
  const pizzaId = order.json('pizza.id'); // correlation: the id travels to the next request

  sleep(1);

  const rating = http.post(
    `${BASE_URL}/api/ratings`,
    JSON.stringify({ stars: STARS, pizza_id: pizzaId }),
    auth,
  );
  check(rating, {
    'rating is 201': (r) => r.status === 201,
    'rating has an id': (r) => r.json('id') > 0,
    'rating points at our pizza': (r) => r.json('pizza_id') === pizzaId,
    'stars are what we sent': (r) => r.json('stars') === STARS,
  });
}
