// JavaScript for k6: errors, try/catch and failing on purpose.
// Run: k6 run 08_errors.js   (it prints one "script exception" on purpose)
import http from 'k6/http';
import { check, fail } from 'k6';
import exec from 'k6/execution';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 3 };
const BASE_URL = 'http://localhost:3333';

// ---
// An HTTP error is NOT a JavaScript error. A 401 or 500 comes back as a normal
// response object; k6 counts it in http_req_failed and the script carries on.
// So the next line must not assume the body has what you wanted.
// Here we leave the token out on purpose: QuickPizza answers 401.

  // ---
  // Iteration 0: guard the response. check() records pass or fail and returns
  // a boolean, so we can stop this iteration early instead of crashing later.


  // ---
  // Iteration 1: try/catch for code that can throw, such as parsing a body
  // that is not JSON. finally runs in both cases; use it for clean-up.


  // ---
  // Iteration 2: an error nobody catches ends THIS iteration only.
  // k6 logs it, starts the next iteration, and still exits with code 0.
  // That is why a broken script can look like a very fast test: watch for
  // "script exception" in the output and for a request count that is too low.


// ---
// When the test cannot continue at all, say so. fail() throws with your
// message; inside setup() any throw aborts the whole test before load starts.
// exec.test.abort('reason') stops a running test from anywhere.
