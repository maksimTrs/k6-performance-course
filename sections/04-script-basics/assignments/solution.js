// Section 4 assignment, solution: script the pizza recommendation call
// Run:  k6 run solution.js ; echo "exit code: $?"
//       k6 run --once solution.js

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';

// ---
// Requirement 1: the base URL comes from the environment, with a default.
// Requirement 3: the load is in the script. Requirement 8: the threshold.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  vus: 3,
  duration: '15s',
  thresholds: {
    checks: ['rate>0.99'],
  },
};

// ---
// Requirement 2: fail fast when the application is not there.
// A connection error gives status 0, which is also "not 200".
export function setup() {
  const res = http.get(`${BASE_URL}/ready`);
  if (res.status !== 200) {
    exec.test.abort(`QuickPizza is not ready at ${BASE_URL} (status ${res.status})`);
  }
}

// ---
// The request data is the same in every iteration, so build it once in
// init code. JSON.stringify is the step people forget: pass an object
// and k6 sends a form, which this API rejects with 400.
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};
const body = JSON.stringify({
  maxCaloriesPerSlice: 700,
  mustBeVegetarian: true,
  maxNumberOfToppings: 4,
  minNumberOfToppings: 2,
});

// ---
// Requirement 4: one POST per iteration.
// Requirement 5, first two checks: status and header.
export default function () {
  const res = http.post(`${BASE_URL}/api/pizza`, body, { headers });

  const ok = check(res, {
    'status is 200': (r) => r.status === 200,
    'content type is JSON': (r) => String(r.headers['Content-Type']).includes('application/json'),
  });

  // ---
  // Requirement 6: log on failure only, then leave the iteration.
  // The body checks below would throw on a non-JSON error body.
  if (!ok) {
    console.error(`pizza request failed: ${res.status} ${String(res.body).substring(0, 100)}`);
    sleep(1);
    return;
  }

  // ---
  // Requirement 5, the body checks. Parse once, check the parsed value.
  // check() accepts any value as its first argument, not only a response.
  const reco = res.json();
  check(reco, {
    'pizza has a name': (p) => typeof p.pizza.name === 'string' && p.pizza.name.length > 0,
    'pizza is vegetarian': (p) => p.vegetarian === true,
    'calories is above 0': (p) => typeof p.calories === 'number' && p.calories > 0,
    'every ingredient is vegetarian': (p) => p.pizza.ingredients.every((i) => i.vegetarian === true),
  });

  // ---
  // Requirement 7: random think time from 1 to 3 seconds.
  sleep(1 + Math.random() * 2);
}

// ---
// Answers to the questions.
// 1. --vus 2 wins. Command line flags are stronger than environment
//    variables, which are stronger than the script, which is stronger
//    than a config file.
// 2. Exit code 0. Checks only record results. Without a threshold on
//    "checks" nothing can fail the run.
// 3. One iteration is about 2 s on average (the think time; the request
//    takes milliseconds). 3 VUs / 2 s = about 1.5 requests per second.
