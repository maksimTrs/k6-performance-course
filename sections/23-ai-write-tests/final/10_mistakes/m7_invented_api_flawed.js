// Mistake 7  An API that does not exist (FLAWED on purpose).
// http.fetch() is not a k6 function. The AI mixed k6 with the browser's fetch().
// Run it, then:  echo $?   The exit code is 0, with zero requests sent.
// The k6 MCP tool validate_script answers "valid": true for this file
// (see ai/reference/k6-mcp/call_validate_bad_api.json). Read stderr, not the flag.
//   k6 run m7_invented_api_flawed.js; echo "exit code: $?"
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// The threshold looks strict. With no requests at all, the rate is 0 and it passes.
export const options = {
  vus: 1,
  iterations: 3,
  thresholds: { http_req_failed: ['rate<0.01'] },
};

// ---
// The first line throws "TypeError: Object has no member 'fetch'".
// k6 logs the error, ends THIS iteration and starts the next one.
// An exception inside an iteration does not fail the run.
export default function () {
  const res = http.fetch(`${BASE_URL}/api/quotes`);
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}
