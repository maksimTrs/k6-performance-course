// Mistake 7  An API that does not exist (FIXED).
// The real call is http.get(). Two thresholds now catch "the script did nothing".
//   k6 run m7_invented_api_fixed.js; echo "exit code: $?"
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A rate threshold cannot see a test that sent nothing. A COUNT threshold can:
// "at least 3 requests were sent". If the script throws before the request,
// the count is 0 and the run fails. (count works on counters like http_reqs;
// `checks` is a rate metric and only supports rate.)
export const options = {
  vus: 1,
  iterations: 3,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_reqs: ['count>=3'],
    checks: ['rate>0.99'],
  },
};

// ---
// How to check an API name before you trust it:
//   k6 x docs http            the module page, offline, for YOUR k6 version
//   k6 x docs search <word>   search the docs
// The MCP tools list_sections and get_documentation give the assistant the same pages.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}
