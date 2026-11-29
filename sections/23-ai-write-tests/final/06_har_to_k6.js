// HAR to k6: the golden answer.
// Input: ai/samples/quickpizza-session.har (16 requests recorded by ai/samples/make_har.py).
// Prompt: ai/prompts/06_har_to_k6.md.
//   k6 run sections/23-ai-write-tests/final/06_har_to_k6.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';

// --- keep
// Where the recording was made. The HAR has this host in every URL; the script has it once.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// A recording is ONE user. The load is a decision the HAR cannot make,
// so it is small here and comes from the environment in a real test.
export const options = {
  vus: Number(__ENV.VUS || 3),
  duration: __ENV.DURATION || '15s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:POST /api/pizza}': ['p(95)<500'],
  },
};

// ---
// The HAR has 9 static requests (page, png, js). A browser loads them in parallel
// and then caches them. We keep the page plus two files as one batch, so the test
// still touches the static path, and drop the rest. Say this choice out loud in review.
function openHomePage() {
  const responses = http.batch([
    ['GET', `${BASE_URL}/`, null, { tags: { name: 'GET /' } }],
    ['GET', `${BASE_URL}/images/pizza.png`, null, { tags: { name: 'GET static' } }],
    ['GET', `${BASE_URL}/api/quotes`, null, { tags: { name: 'GET /api/quotes' } }],
  ]);
  check(responses[0], { 'home: status 200': (r) => r.status === 200 });
}

export default function () {
  group('open the site', openHomePage);
  sleep(1.2); // the gap between the page load and the sign-up in the recording

  // ---
  // The recording has username "har_user_1763..." in it. Replaying it gives
  // "username already taken" from the second iteration on. Every iteration needs its own user.
  const user = { username: `har_${__VU}_${__ITER}_${Date.now()}`, password: 'replayed-pass-1' };
  let token;
  group('sign up and log in', () => {
    const signup = http.post(`${BASE_URL}/api/users`, JSON.stringify(user), {
      headers: JSON_HEADERS,
      tags: { name: 'POST /api/users' },
    });
    check(signup, { 'signup: status 201': (r) => r.status === 201 });
    const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(user), {
      headers: JSON_HEADERS,
      tags: { name: 'POST /api/users/token/login' },
    });
    check(login, { 'login: status 200': (r) => r.status === 200 });
    // ---
    // Correlation 1. The recorded header was "Authorization: Token FBdbhZhiEHxQZLkS".
    // That token belongs to the recorded user. Take the token from THIS login instead.
    token = login.json('token');
  });
  if (!token) return;
  sleep(2);

  group('order and rate', () => {
    const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };
    const pizza = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false, maxNumberOfToppings: 5, minNumberOfToppings: 2 }),
      { ...auth, tags: { name: 'POST /api/pizza' } },
    );
    check(pizza, { 'pizza: status 200': (r) => r.status === 200 });
    if (pizza.status !== 200) return;
    sleep(1.5);
    // ---
    // Correlation 2. The recording rated pizza_id 9737. Rate the pizza we just got.
    const rating = http.post(
      `${BASE_URL}/api/ratings`,
      JSON.stringify({ pizza_id: pizza.json('pizza.id'), stars: 5 }),
      { ...auth, tags: { name: 'POST /api/ratings' } },
    );
    check(rating, { 'rating: status 201': (r) => r.status === 201 });
    const list = http.get(`${BASE_URL}/api/ratings`, { ...auth, tags: { name: 'GET /api/ratings' } });
    check(list, { 'ratings: has ours': (r) => r.status === 200 && r.json('ratings').length > 0 });
  });
  sleep(1);
}
