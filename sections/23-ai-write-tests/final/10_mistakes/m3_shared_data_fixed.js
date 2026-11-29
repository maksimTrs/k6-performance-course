// Mistake 3  Shared test data (FIXED).
// Same request: "8 users from users.json each register once".
//   k6 run -e RUN_ID=$(date +%s) m3_shared_data_fixed.js
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// SharedArray parses the file ONCE and shares one read-only copy between all VUs.
// The function runs a single time, however many VUs there are.
const users = new SharedArray('users', () => JSON.parse(open('./data/users.json')));

export const options = {
  scenarios: { register: { executor: 'per-vu-iterations', vus: 8, iterations: 1 } },
  thresholds: { checks: ['rate==1'] },
};

// ---
// exec.scenario.iterationInTest is a counter that is unique across ALL VUs
// in the scenario: 0, 1, 2 ... Use it as the row number and no two iterations
// ever take the same user. (__VU also works here, but only because each VU runs once.)
export default function () {
  const user = users[exec.scenario.iterationInTest % users.length];
  // ---
  // RUN_ID makes the usernames new on every run, because a registration can only
  // happen once. Test data has a lifetime: plan how it is created and cleaned up.
  const res = http.post(
    `${BASE_URL}/api/users`,
    JSON.stringify({ username: `${user.username}_${__ENV.RUN_ID || Date.now()}`, password: user.password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /api/users' } },
  );
  check(res, { 'registered (201)': (r) => r.status === 201 });
}
