// Mistake 6  A test that cannot fail (FLAWED on purpose).
// Every request gets a 401 and every check fails. Run it, then run:  echo $?
// The exit code is 0. A pipeline would show this test as green.
//   k6 run m6_cannot_fail_flawed.js; echo "exit code: $?"
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Load, but no thresholds. The AI wrote checks and stopped there,
// because most examples it learned from stop there.
export const options = {
  vus: 2,
  duration: '5s',
};

// ---
// No Authorization header, so /api/pizza answers 401 every time.
// A failed check only adds one to a counter. It does not stop the test,
// it does not change the exit code, and nobody reads the counter in CI.
export default function () {
  const res = http.post(`${BASE_URL}/api/pizza`, '{}', {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'POST /api/pizza' },
  });
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(0.5);
}
