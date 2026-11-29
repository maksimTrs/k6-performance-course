// Debugging: --http-debug, redacting secrets, console.log
// Run each line and compare what is printed:
//   k6 run 08_debugging.js
//   k6 run --http-debug 08_debugging.js
//   k6 run --http-debug=full 08_debugging.js
//   k6 run --http-debug=full --http-debug-redact 08_debugging.js
//   k6 run --console-output debug.log 08_debugging.js

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Debug with ONE user and ONE iteration. --http-debug prints every request
// and response. With 50 VUs that is thousands of lines and tells you
// nothing.
export const options = { vus: 1, iterations: 1 };

// ---
// The request under the microscope: a POST with a JSON body and a token.
// It has a bug on purpose. The body is passed as an object.
// Run the script first and read the status before you look for the bug.
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};
const restrictions = { mustBeVegetarian: true, maxNumberOfToppings: 3 };

export default function () {
  const buggy = http.post(`${BASE_URL}/api/pizza`, restrictions, { headers });

  // ---
  // Level 1: console.log. Print the status and the start of the body.
  // console.log, console.warn and console.error all work. Log on failure
  // only. A log line for every request slows the load generator down and
  // buries the one line you need.
  if (buggy.status !== 200) {
    console.error(`pizza request failed: ${buggy.status} ${String(buggy.body).substring(0, 80)}`);
  }

  // ---
  // Level 2: --http-debug=full shows the exact bytes k6 sent. Look at the
  // request body in that output: maxNumberOfToppings=3&mustBeVegetarian=true
  // k6 turned the object into a FORM, not JSON, and the API rejects it.
  // The fix: JSON.stringify the body yourself.
  const fixed = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(restrictions), { headers });

  check(fixed, { 'fixed request returns 200': (r) => r.status === 200 });
  console.log(`fixed request: ${fixed.status}, pizza "${fixed.json('pizza.name')}"`);

  // ---
  // Level 3: redaction, new in k6 v2.4. The debug output contains the
  // Authorization header. In a CI log that is a leaked credential.
  // Add --http-debug-redact and k6 prints the header name with the value
  // masked. Use the two flags together whenever the output leaves your
  // machine. (Here the token is a public demo token. At work it is not.)

  // ---
  // Two more tools:
  //   --console-output debug.log   sends console.log lines to a file
  //   --verbose                    shows what k6 itself is doing
  // Add them only when the first three levels did not answer the question.

// --- keep
}
