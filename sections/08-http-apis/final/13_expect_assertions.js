// The new `expect` assertions library (k6-testing)
// Run 1 (all pass):                 k6 run 13_expect_assertions.js
// Run 2 (a soft assertion fails):   k6 run -e BREAK=soft 13_expect_assertions.js    exit code 110
// Run 3 (a hard assertion fails):   k6 run -e BREAK=hard 13_expect_assertions.js    exit code 108
// Tip for readable logs in CI:      K6_TESTING_COLORIZE=false k6 run ...
// Verified on k6 v2.4.0 with k6-testing 0.6.1 from jslib.

// ---
// The library is not built into k6. It is a jslib module you import by URL, with the
// version in the path. Pin the version: an import without one cannot be reproduced.
// k6 downloads it when the test starts.
import { expect } from 'https://jslib.k6.io/k6-testing/0.6.1/index.js';

// --- keep
// The usual imports, base URL and a small run: 2 VUs, 6 iterations in total.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 2, iterations: 6 };

export default function () {
  // --- keep
  // Register a user to have a response worth asserting on.
  const username = `expect_${__VU}_${__ITER}_${Date.now()}`;
  const res = http.post(
    `${BASE_URL}/api/users`,
    JSON.stringify({ username: username, password: 'Pizza-123!' }),
    { headers: JSON_HEADERS },
  );

  // ---
  // If you know Playwright or Jest this reads the same: expect(actual).matcher(expected).
  // toBe is exact equality. toHaveProperty looks inside an object. toContain works on
  // strings and arrays. A failure prints expected and received with the line number,
  // which is far more than a check ever tells you.
  expect(res.status).toBe(201);
  expect(res.headers['Content-Type']).toContain('application/json');
  const user = res.json();
  expect(user).toHaveProperty('id');
  expect(user).toHaveProperty('username', username);

  // ---
  // More matchers you will use on API data: numbers, lengths, deep equality, negation.
  // toEqual compares structure and values, so two different objects with the same
  // content are equal. toBe on those would fail.
  expect(user.id).toBeGreaterThan(0);
  expect(user.username).toHaveLength(username.length);
  expect({ username: user.username }).toEqual({ username: username });
  expect(user).not.toHaveProperty('password');

  // ---
  // The second argument is your own message. Write the business rule there, so the
  // failure explains itself to whoever reads the pipeline log.
  const wanted = __ENV.BREAK === 'soft' ? 200 : 201;
  expect.soft(res.status, 'registering a user must answer 201 Created').toBe(wanted);

  // ---
  // That was a SOFT assertion. When it fails the test keeps running, every iteration
  // completes, and at the end k6 exits with code 110, so the pipeline still goes red.
  // A plain expect() is HARD: the first failure ABORTS THE WHOLE TEST, all VUs, with
  // exit code 108. Good for a smoke test. Dangerous in a 30-minute load test,
  // where one odd response would throw away the run.
  if (__ENV.BREAK === 'hard') {
    expect(res.status, 'this hard assertion stops the test').toBe(200);
  }

  // ---
  // So when do you use which? check() counts passes and failures into the checks
  // metric, never stops anything, and feeds thresholds: use it under load.
  // expect() gives precise messages and fails fast: use it in smoke and functional
  // runs, and for browser tests where its retrying matchers wait for the page.
  // They work side by side in one script.
  check(res, { 'registered (201)': (r) => r.status === 201 });
  console.log(`VU ${__VU} finished iteration ${__ITER}`);
}
