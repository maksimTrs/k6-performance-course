// Checks: validating status, body, headers
// Run:  k6 run 05_checks.js

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

export const options = { vus: 2, duration: '5s' };

// ---
// A fast wrong answer is still a wrong answer. Under load an application
// often returns errors or empty pages very quickly, and the response time
// looks great. A check is a named true/false test on a response.
// check(value, { 'name': function that returns true or false })
// Start with the status code.


  // ---
  // Check a header. Header values can carry extras such as a charset,
  // so use includes() instead of ===.


  // ---
  // Check the body. One check call can hold several named checks.
  // Trap: r.json() throws when the body is not JSON. Under load you WILL
  // get an HTML or empty error body one day. Guard with the status so the
  // check fails cleanly instead of crashing the iteration.


  // ---
  // check() returns true only when every check in the call passed.
  // Use that to skip steps that make no sense after a failure.


  // ---
  // Give each check a name that reads well in the summary. The summary
  // groups results by name: "status is 200" with a count of passes and
  // fails. Keep names constant. A name with an id inside it
  // ('pizza 4312 ok') creates a new line for every id.
