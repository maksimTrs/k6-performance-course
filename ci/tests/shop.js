// One script, several test types. The pipeline picks the type, the script holds the shape.
//
//   k6 run -e TEST_TYPE=smoke  ci/tests/shop.js      (default)
//   k6 run -e TEST_TYPE=load   ci/tests/shop.js
//   k6 run -e TEST_TYPE=stress ci/tests/shop.js
//   k6 run -e TEST_TYPE=soak   ci/tests/shop.js
//
// TIME_SCALE shrinks every duration, so a lesson can show the nightly shape in
// seconds:  -e TEST_TYPE=load -e TIME_SCALE=0.05
//
// Target: QuickPizza (local). Never point this at a site you do not own.

import http from 'k6/http';
import { check, sleep } from 'k6';
import { buildReport } from './lib/report.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';
const TEST_TYPE = __ENV.TEST_TYPE || 'smoke';
const TIME_SCALE = Number(__ENV.TIME_SCALE || 1);

// Scale "2m" style durations. Never go below one second.
function t(seconds) {
  return `${Math.max(1, Math.round(seconds * TIME_SCALE))}s`;
}

const PROFILES = {
  smoke: {
    stages: [{ duration: t(15), target: 2 }],
    thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },
  },
  load: {
    stages: [
      { duration: t(120), target: 20 },
      { duration: t(600), target: 20 },
      { duration: t(60), target: 0 },
    ],
    thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<400', 'p(99)<800'] },
  },
  stress: {
    stages: [
      { duration: t(120), target: 20 },
      { duration: t(120), target: 60 },
      { duration: t(120), target: 120 },
      { duration: t(60), target: 0 },
    ],
    // A stress test looks for the limit, so the gate is loose: only a collapse fails it.
    thresholds: { http_req_failed: ['rate<0.05'] },
  },
  soak: {
    stages: [
      { duration: t(300), target: 15 },
      { duration: t(4 * 3600), target: 15 },
      { duration: t(120), target: 0 },
    ],
    thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<400'] },
  },
};

if (!PROFILES[TEST_TYPE]) {
  // An unknown type must stop the pipeline loudly (exit code 107), not run a default.
  throw new Error(`Unknown TEST_TYPE "${TEST_TYPE}". Use one of: ${Object.keys(PROFILES).join(', ')}`);
}

export const options = {
  stages: PROFILES[TEST_TYPE].stages,
  thresholds: PROFILES[TEST_TYPE].thresholds,
  tags: { test_type: TEST_TYPE },
};

export default function () {
  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
  check(quotes, { 'quotes is 200': (r) => r.status === 200 });

  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxNumberOfToppings: 4 }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
    tags: { name: 'pizza' },
  });
  check(pizza, { 'pizza is 200': (r) => r.status === 200 });

  sleep(1);
}

export function handleSummary(data) {
  return buildReport(data, { name: TEST_TYPE });
}
