// Spike test
// Run:  k6 run -e BASE_URL=http://localhost:3343 04_spike.js
// A spike test asks: what happens when traffic jumps in seconds, not
// minutes? A sale opens, a push notification goes out, a TV ad airs.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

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
// Start with a quiet baseline. Without it you cannot say what "normal"
// looked like before the spike, so you cannot say whether the system got
// back to normal afterwards.
export const options = {
  stages: [
    { duration: '10s', target: 10 },
    { duration: '20s', target: 10 },

    // ---
    // The spike: from 10 to 300 users in 5 seconds. The short ramp is the
    // whole point. Autoscaling needs a minute or more to add servers.
    // A connection pool has to open many connections at once. Caches are
    // cold for the new users. None of that is tested by a slow ramp.
    { duration: '5s', target: 300 },
    { duration: '30s', target: 300 },

    // ---
    // Drop back just as fast, then keep watching at the baseline level.
    // The recovery period is where the finding usually is: a queue that
    // takes minutes to drain, or a pool that never gives connections back.
    { duration: '5s', target: 10 },
    { duration: '30s', target: 10 },
    { duration: '5s', target: 0 },
  ],

  // ---
  // During a spike some errors may be acceptable. That is a business
  // decision, so write it down as a threshold. Here: up to 10 % errors.
  thresholds: {
    http_req_failed: ['rate<0.10'],
  },
};

// ---
// Same journey as every other test in this section.
export default function () {
  orderPizza();
}

// ---
// Spike or stress? Both go above normal load. The difference is time.
//   stress: climbs in steps, minutes per step. Finds WHERE it bends.
//   spike:  jumps in seconds. Finds whether it survives the SHOCK.
// A system can pass a stress test at 300 users and still fail a spike to
// 300, because nothing had time to warm up or scale.
// Mistake to avoid: ending the test at the top of the spike. Half of
// what a spike test tells you comes from the minutes after it.
