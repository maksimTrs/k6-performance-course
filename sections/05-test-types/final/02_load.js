// Load test with stages: ramp up, hold, ramp down
// Run:  k6 run 02_load.js
// A load test asks: does the system meet its targets under the traffic we
// EXPECT on a normal busy day? Not more. Finding the limit is a different
// test.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// The journey from the smoke test, unchanged.
function orderPizza() {
  const quotes = http.get(`${BASE_URL}/api/quotes`);
  check(quotes, { 'quotes: status 200': (r) => r.status === 200 });
  sleep(1);

  const body = JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false });
  const pizza = http.post(`${BASE_URL}/api/pizza`, body, { headers });
  check(pizza, {
    'pizza: status 200': (r) => r.status === 200,
    'pizza: has a name': (r) => r.status === 200 && r.json('pizza.name') !== '',
  });
  sleep(1);
}

// ---
// "vus" and "duration" give a flat line. Real traffic does not start at
// full strength, so a load test has three parts, written as stages.
// Each stage says: over this much time, move to this many VUs.
// Part 1, ramp up: go from 0 to 50 users in 30 seconds. A gradual start
// lets caches, connection pools and autoscaling warm up, as in real life.
export const options = {
  stages: [
    { duration: '30s', target: 50 },

    // ---
    // Part 2, hold: stay at 50 users. This is the part you measure.
    // The target equals the previous one, so the line is flat.
    // In a real test the hold is long enough to be meaningful: 5 minutes
    // of ramp, 20 to 60 minutes of hold. The course uses 1 minute so the
    // lesson fits on screen.
    { duration: '1m', target: 50 },

    // ---
    // Part 3, ramp down: back to 0. It shows whether the system recovers
    // and it avoids cutting off requests in flight.
    { duration: '30s', target: 0 },
  ],

  // ---
  // Thresholds for a load test come from the requirements, not from
  // guessing. Example requirement: "95 % of requests under 500 ms and
  // fewer than 1 % errors at 50 concurrent users". If you have no
  // requirement yet, run once, look at the numbers and agree on targets
  // with the team. The concepts section covered where these come from.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

// ---
// The VU code is one line: run the journey.
export default function () {
  orderPizza();
}

// ---
// How many users is "expected load"? Do not invent it.
// 50 VUs with this journey (about 2 s per iteration, 2 requests) is about
// 25 iterations and 50 requests per second. Compare that with production:
// requests per second at the busy hour, from your access logs or
// monitoring. The next section turns them into a workload model.
// Mistake to avoid: ramping straight to the hold level in 1 second. That
// is a spike test, and its results answer a different question.
