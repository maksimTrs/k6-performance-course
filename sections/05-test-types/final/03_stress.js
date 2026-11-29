// Stress test
// Run:  k6 run -e BASE_URL=http://localhost:3343 03_stress.js
//       (3343 is the one-CPU QuickPizza: docker compose --profile limited up -d)
// A stress test asks: what happens ABOVE the expected load? Does the
// system slow down gently, or does it start returning errors? And does it
// recover when the pressure drops?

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
// The shape is a staircase. Start at the normal load from the load test
// (50 users), then go beyond it in steps: 2 times, then 4 times normal.
// Each step has a ramp and a hold. The hold matters: a system can survive
// 10 seconds of overload on its buffers and queues and still fall over
// after 30.
export const options = {
  stages: [
    { duration: '20s', target: 50 }, // normal load
    { duration: '30s', target: 50 },
    { duration: '20s', target: 100 }, // 2x
    { duration: '30s', target: 100 },
    { duration: '20s', target: 200 }, // 4x
    { duration: '30s', target: 200 },

    // ---
    // The last stage is part of the test, not tidying up. After the
    // overload, does the response time come back to normal, or does the
    // system stay slow until somebody restarts it?
    { duration: '30s', target: 0 },
  ],

  // ---
  // The thresholds are looser than in the load test. Some slowdown is
  // acceptable under stress. What you write down here is the agreement
  // about how MUCH: up to 5 % errors and a p95 under 2 seconds.
  // No abortOnFail: we want to watch the whole staircase, even when the
  // top step fails.
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
  },
};

// ---
// Same journey, same think time.
export default function () {
  orderPizza();
}

// ---
// Reading a stress test. One summary number hides the story, because it
// mixes the calm steps with the overloaded one. Watch the test while it
// runs, step by step, on a live dashboard:
//   response time rises a little at each step   -> degrades gently
//   errors appear at one step and stay           -> you found a limit
//   errors continue after the ramp down          -> it does not recover
// Mistake to avoid: calling a red stress test a failed test. A stress
// test that finds the weak step did its job. The finding is the result.
