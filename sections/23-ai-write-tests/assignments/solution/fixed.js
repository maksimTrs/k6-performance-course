// Solution: the ratings test, fixed.
//   k6 run --secret-source=mock=qp_new_user_password=assignment-pass-1 fixed.js; echo "exit code: $?"
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import secrets from 'k6/secrets';

// ---
// Mistake 4 fixed: the host comes from the environment, the password from a secret source.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// Mistake 1 fixed: 30 per second is an arrival rate. One iteration takes about 1.2 s
// (think time plus four requests), so 30 x 1.2 = 36 VUs; we allocate 60.
// Mistake 6 fixed: five thresholds. The count one fails a run that sent nothing.
export const options = {
  scenarios: {
    ratings: {
      executor: 'constant-arrival-rate',
      rate: 30,
      timeUnit: '1s',
      duration: '20s',
      preAllocatedVUs: 60,
      maxVUs: 120,
    },
  },
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:POST /api/ratings}': ['p(95)<300'],
    dropped_iterations: ['count==0'],
    http_reqs: ['count>=500'],
  },
};

// ---
// Mistake 3 fixed: every VU registers its own user, once, and keeps its own token.
// exec.vu.idInTest is unique in the whole test, even with several scenarios.
let token = null;

async function signIn() {
  const password = await secrets.get('qp_new_user_password');
  const user = { username: `asg_${exec.vu.idInTest}_${Date.now()}`, password };
  http.post(`${BASE_URL}/api/users`, JSON.stringify(user), { headers: JSON_HEADERS, tags: { name: 'POST /api/users' } });
  const res = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(user), {
    headers: JSON_HEADERS,
    tags: { name: 'POST /api/users/token/login' },
  });
  check(res, { 'logged in': (r) => r.status === 200 });
  // Mistake 5 fixed (part 1): the token is read from the login response.
  return res.status === 200 ? res.json('token') : null;
}

export default async function () {
  token = token || (await signIn());
  if (!token) return;
  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };

  const pizza = http.post(`${BASE_URL}/api/pizza`, '{}', { ...auth, tags: { name: 'POST /api/pizza' } });
  if (!check(pizza, { 'got pizza': (r) => r.status === 200 })) return;

  // ---
  // Mistake 2 fixed: the user looks at the pizza before rating it.
  sleep(0.5 + Math.random());

  // ---
  // Mistake 5 fixed (part 2): the pizza id comes from the pizza response.
  const rating = http.post(
    `${BASE_URL}/api/ratings`,
    JSON.stringify({ pizza_id: pizza.json('pizza.id'), stars: 1 + Math.floor(Math.random() * 5) }),
    { ...auth, tags: { name: 'POST /api/ratings' } },
  );
  if (!check(rating, { rated: (r) => r.status === 201 })) return;

  // ---
  // Mistake 8 fixed: the URL has the id, the metric name has the route.
  const read = http.get(`${BASE_URL}/api/ratings/${rating.json('id')}`, {
    ...auth,
    tags: { name: 'GET /api/ratings/{id}' },
  });
  check(read, { 'rating readable': (r) => r.status === 200 });
}
