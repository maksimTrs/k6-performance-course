// Our very first k6 test
// Run:  k6 run 03_first_run.js
// The target is our own practice shop, QuickPizza, on this machine.

// --- keep
// Imports. Already in the file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

// ---
// Options say how big the test is: two virtual users, for five seconds.
// A virtual user is one simulated visitor, repeating the function below in a loop.
export const options = {
  vus: 2,
  duration: '5s',
};

// ---
// The default function is what every virtual user does, again and again:
// ask the shop for a quote, and check that the answer says 200, which means OK.
export default function () {
  const res = http.get('http://localhost:3333/api/quotes');
  check(res, { 'status is 200': (r) => r.status === 200 });
}
