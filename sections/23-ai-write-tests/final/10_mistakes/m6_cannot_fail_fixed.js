// Mistake 6  A test that cannot fail (FIXED).
// Same broken request on purpose: now k6 exits with 99 and the pipeline goes red.
//   k6 run m6_cannot_fail_fixed.js; echo "exit code: $?"
// Add the header to see it pass:  k6 run -e TOKEN=abcdef0123456789 m6_cannot_fail_fixed.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Thresholds are the pass/fail rules. Three of them cover the three ways a test is bad:
// the checks fail, the requests fail, or it is too slow.
// A crossed threshold makes k6 exit with code 99.
export const options = {
  vus: 2,
  duration: '5s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:POST /api/pizza}': ['p(95)<500'],
  },
};

// ---
// The token is optional so you can see both results from one file.
// Without it the request is the same 401 as in the flawed version.
export default function () {
  const headers = { 'Content-Type': 'application/json' };
  if (__ENV.TOKEN) headers.Authorization = `Token ${__ENV.TOKEN}`;
  const res = http.post(`${BASE_URL}/api/pizza`, '{}', { headers, tags: { name: 'POST /api/pizza' } });

  // ---
  // Check the body too. "Status 200" alone passes on an empty or wrong answer.
  check(res, {
    'status is 200': (r) => r.status === 200,
    'body has a pizza': (r) => r.status === 200 && r.json('pizza.name') !== undefined,
  });
  sleep(0.5);
}
