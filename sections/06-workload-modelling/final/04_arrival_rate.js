// constant-arrival-rate and ramping-arrival-rate
// Target: QuickPizza, POST /api/pizza (asks for a pizza recommendation).
//
//   k6 run 04_arrival_rate.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const HEADERS = {
  'Content-Type': 'application/json',
  Authorization: 'token abcdef0123456789',
};

// ---
// rate and timeUnit belong together: "rate iterations per timeUnit".
// 10 per '1s' is 10 per second. 90 per '1m' is 1.5 per second.
// Use timeUnit when the business number is per minute or per hour.
// It saves you from fractions, because rate must be a whole number.
const steady = {
  executor: 'constant-arrival-rate',
  rate: 10,
  timeUnit: '1s',
  duration: '10s',
  preAllocatedVUs: 10,
  maxVUs: 20,
  exec: 'orderPizza',
};

// ---
// ramping-arrival-rate changes the rate over stages.
// startRate is where it begins. Each stage moves in a straight line to target.
// Here: start at 10 per second, climb to 30, hold, then go down to 0.
// It starts after the steady part, so we see both in one run.
const ramp = {
  executor: 'ramping-arrival-rate',
  startRate: 10,
  timeUnit: '1s',
  stages: [
    { duration: '5s', target: 30 },
    { duration: '5s', target: 30 },
    { duration: '5s', target: 0 },
  ],
  preAllocatedVUs: 20,
  maxVUs: 40,
  startTime: '10s',
  exec: 'orderPizza',
};

// ---
// Thresholds per scenario prove the rate we asked for is the rate we got.
// steady: 10 per second for 10 s is 100 iterations.
// ramp: the area under the line. 5 s from 10 to 30 is 100, 5 s at 30 is 150,
// 5 s from 30 to 0 is 75. Together 325. Work it out before you run.
export const options = {
  scenarios: { steady, ramp },
  thresholds: {
    'iterations{scenario:steady}': ['count>=98'],
    'iterations{scenario:ramp}': ['count>=315'],
    dropped_iterations: ['count==0'],
  },
};

// ---
// One iteration = one order. No sleep at the end.
// In an arrival-rate executor the rate is the pacing. A sleep here would not
// lower the load. It would only make each VU busy longer, so you need more VUs.
export function orderPizza() {
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({ maxCaloriesPerSlice: 1000 }), { headers: HEADERS });
  check(res, { 'got a pizza': (r) => r.status === 200 && r.json('pizza.name') !== '' });
}
