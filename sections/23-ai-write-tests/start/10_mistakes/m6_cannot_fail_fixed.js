// Mistake 6  A test that cannot fail (FIXED).
// Same broken request on purpose: now k6 exits with 99 and the pipeline goes red.
//   k6 run m6_cannot_fail_fixed.js; echo "exit code: $?"
// Add the header to see it pass:  k6 run -e TOKEN=abcdef0123456789 m6_cannot_fail_fixed.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Thresholds are the pass/fail rules. Three of them cover the three ways a test is bad:
// the checks fail, the requests fail, or it is too slow.
// A crossed threshold makes k6 exit with code 99.


// ---
// The token is optional so you can see both results from one file.
// Without it the request is the same 401 as in the flawed version.


  // ---
  // Check the body too. "Status 200" alone passes on an empty or wrong answer.
