// Section 5 assignment, solution part 3: confirm the safe rate
// Run:  docker restart quickpizza-limited
//       k6 run -e BASE_URL=http://localhost:3343 -e RATE=60 solution_confirm.js ; echo "exit code: $?"

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3343';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// ---
// The rate to confirm: 70 % of the lowest breakpoint you measured.
// It comes from the command line so you can lower it without editing.
const RATE = Number(__ENV.RATE || 60);

// ---
// constant-arrival-rate holds one request rate for a set time.
// This is a load test expressed in requests per second.
export const options = {
  scenarios: {
    confirm: {
      executor: 'constant-arrival-rate',
      rate: RATE,
      timeUnit: '1s',
      duration: __ENV.DURATION || '1m',
      preAllocatedVUs: 50,
      maxVUs: 300,
    },
  },
  // ---
  // The load-test thresholds, with no abort: we want the full minute.
  // The extra rule on dropped_iterations catches the case where k6 could
  // not send the planned rate, which would make a "pass" meaningless.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    dropped_iterations: ['count==0'],
  },
};

// ---
// The same request as in the breakpoint test.
export default function () {
  const body = JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false });
  const res = http.post(`${BASE_URL}/api/pizza`, body, { headers });
  check(res, { 'pizza: status 200': (r) => r.status === 200 });
}
