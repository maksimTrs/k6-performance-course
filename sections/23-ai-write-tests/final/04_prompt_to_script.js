// Prompt to script: the golden answer.
// The prompt is in ai/prompts/04_prompt_to_script.md. This file is what a good
// answer looks like. We wrote it by hand and ran it, so we can judge the AI's version.
//   k6 run sections/23-ai-write-tests/final/04_prompt_to_script.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

// ---
// Nothing about the target is hard-coded. The prompt said "local QuickPizza",
// so the default is localhost, and one -e flag points the test somewhere else.
// The trap: AI likes to write the public demo URL. Never load test a site you do not own.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const PASSWORD = __ENV.QP_PASSWORD || '12345678'; // the documented demo password, not a secret

// ---
// The prompt asked for "5 orders per second". A rate is an OPEN model:
// constant-arrival-rate starts 5 iterations every second, however slow the server is.
// The trap: constant-vus with 5 VUs is NOT 5 per second. It slows down when the server does.
export const options = {
  scenarios: {
    order_pizza: {
      executor: 'constant-arrival-rate',
      rate: 5,
      timeUnit: '1s',
      duration: __ENV.DURATION || '20s',
      // VUs needed = rate x iteration time = 5/s x about 3 s = 15. Allocate a few more.
      preAllocatedVUs: 20,
      maxVUs: 40,
    },
  },
  // ---
  // The prompt gave two pass/fail numbers. Thresholds turn them into an exit code.
  // dropped_iterations is the honest one: if k6 could not start an iteration on time,
  // the test did not apply the load we asked for.
  thresholds: {
    'http_req_duration{name:POST /api/pizza}': ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    dropped_iterations: ['count==0'],
  },
};

// ---
// Log in once per VU, not once per iteration. A real user does not log in before
// every click. The token lives in a VU-level variable: each VU has its own copy.
let token = null;

function login() {
  const res = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: 'default', password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /api/users/token/login' } },
  );
  // If login fails there is nothing to test. Stop the whole run with a clear reason.
  if (res.status !== 200) exec.test.abort(`login failed: ${res.status} ${res.body}`);
  return res.json('token');
}

// ---
// One iteration = one order. The pizza id comes from THIS response and goes into
// the rating: that is correlation. A check proves the body is a pizza, not only "200".
export default function () {
  token = token || login();
  const params = {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
    tags: { name: 'POST /api/pizza' },
  };
  const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxNumberOfToppings: 5 }), params);
  const ok = check(res, {
    'pizza: status 200': (r) => r.status === 200,
    'pizza: has a name': (r) => r.status === 200 && r.json('pizza.name') !== undefined,
  });
  if (!ok) return;

  // ---
  // Think time: the user reads the recommendation before rating it.
  // In an arrival-rate test sleep does not change the rate; it keeps each VU realistic
  // and is the reason we pre-allocated more than 5 VUs.
  sleep(1 + Math.random() * 2);
  const rating = http.post(
    `${BASE_URL}/api/ratings`,
    JSON.stringify({ pizza_id: res.json('pizza.id'), stars: 5 }),
    { ...params, tags: { name: 'POST /api/ratings' } },
  );
  check(rating, { 'rating: status 201': (r) => r.status === 201 });
}
