// The full flow: register, log in, order pizza, rate it
// Run: k6 run 05_full_flow.js
// One user journey, end to end, with correlation at every step:
//   username -> login -> token -> pizza id -> rating id

// --- keep
// Imports and constants.
import http from 'k6/http';
import { check, group, sleep, fail } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// A small, short load: 5 users for 20 seconds. Thresholds make the run pass or fail.
// The checks threshold matters most here: a flow test is only useful if the steps work.
export const options = {
  vus: 5,
  duration: '20s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  // ---
  // Step 1, register. Every iteration is a new customer with a new name.
  // If registration fails there is no point continuing, so stop this iteration.
  const creds = { username: `flow_${__VU}_${__ITER}_${Date.now()}`, password: 'Pizza-123!' };
  let token;
  group('01 register and log in', () => {
    const reg = http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), {
      headers: JSON_HEADERS,
    });
    if (!check(reg, { 'registered (201)': (r) => r.status === 201 })) {
      fail(`register failed: ${reg.status} ${reg.body}`);
    }

    // ---
    // Step 2, log in with the same credentials and keep the token.
    const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
      headers: JSON_HEADERS,
    });
    if (!check(login, { 'logged in (200)': (r) => r.status === 200 })) {
      fail(`login failed: ${login.status} ${login.body}`);
    }
    token = login.json('token');
  });
  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };
  sleep(1); // the user looks at the page

  // ---
  // Step 3, order a pizza. The response gives the pizza id we need for the rating.
  let pizzaId;
  group('02 order pizza', () => {
    const order = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify({ maxNumberOfToppings: 5 }),
      auth,
    );
    check(order, {
      'pizza ordered (200)': (r) => r.status === 200,
      'pizza has a name': (r) => r.json('pizza.name') !== '',
    });
    pizzaId = order.json('pizza.id');
  });
  sleep(2); // the user reads the recipe

  // ---
  // Step 4, rate it. The pizza id goes INTO the body this time, not the URL.
  // The API answers 201 with the rating, including its own new id.
  group('03 rate pizza', () => {
    const stars = 1 + Math.floor(Math.random() * 5);
    const rate = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ stars: stars, pizza_id: pizzaId }),
      auth,
    );
    check(rate, {
      'rating created (201)': (r) => r.status === 201,
      'rating is for our pizza': (r) => r.json('pizza_id') === pizzaId,
    });

    // ---
    // Step 5, read it back. A flow test should end by proving the data landed:
    // this user's ratings list now holds exactly one rating, for this pizza.
    const list = http.get(`${BASE_URL}/api/ratings`, auth);
    check(list, {
      'ratings listed (200)': (r) => r.status === 200,
      'exactly one rating': (r) => r.json('ratings.#') === 1,
      'it is our pizza': (r) => r.json('ratings.0.pizza_id') === pizzaId,
    });
  });
  sleep(1);
}
