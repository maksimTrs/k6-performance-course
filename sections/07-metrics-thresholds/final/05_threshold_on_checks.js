// A threshold on checks
// A failed check does NOT fail the test. It is only counted.
// To make checks matter, put a threshold on the `checks` metric.
// Target: QuickPizza. /api/status/500 gives us errors on demand.
//
//   k6 run 05_threshold_on_checks.js ; echo "exit code: $?"
//   k6 run -e ERROR_PERCENT=10 05_threshold_on_checks.js ; echo "exit code: $?"

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};
const ERROR_PERCENT = Number(__ENV.ERROR_PERCENT || 0);

// ---
// `checks` is a Rate metric: passed checks divided by all checks.
// Three levels of rule, from wide to narrow:
//   checks                         every check in the test together
//   checks{flow:order}             only checks we tagged with flow=order
//   checks{check:pizza has a name} one check, by its own name
// The `check` tag is added by k6 and holds the text of the check.
export const options = {
  vus: 5,
  duration: '10s',
  thresholds: {
    checks: ['rate>0.99'],
    'checks{flow:order}': ['rate>0.999'],
    'checks{check:pizza has a name}': ['rate==1'],
    'checks{flow:health}': ['rate>0.95'],
  },
};

// ---
// The order flow. The third argument of check() is a tags object.
// Every check in this call gets flow=order, so the threshold can find them.
function order() {
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({}), JSON_AUTH);
  check(
    res,
    {
      'order status is 200': (r) => r.status === 200,
      'pizza has a name': (r) => r.status === 200 && r.json('pizza.name').length > 0,
    },
    { flow: 'order' }
  );
}

// ---
// The health flow. ERROR_PERCENT sends some of the calls to an endpoint
// that always answers 500, so this check fails for that share of calls.
function health() {
  const broken = Math.random() * 100 < ERROR_PERCENT;
  const res = http.get(broken ? `${BASE}/api/status/500` : `${BASE}/api/status/200`);
  check(res, { 'health status is 200': (r) => r.status === 200 }, { flow: 'health' });
}

// ---
// Run it clean first, then with ERROR_PERCENT=10.
// The health threshold breaks, and the global one too: 1 in 3 checks is a
// health check, so 10% health errors is about 3% of all checks.
// The order rules stay green. Narrow rules tell you WHERE it broke.
export default function () {
  order();
  health();
  sleep(0.2);
}
