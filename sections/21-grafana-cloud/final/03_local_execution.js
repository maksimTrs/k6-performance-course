// `k6 cloud run --local-execution`
//
// needs-owner-account. The load is generated on YOUR machine, so it can reach
// localhost and private networks. Only the results are streamed to Grafana Cloud.
//
//   k6 cloud run --local-execution 03_local_execution.js
//   k6 cloud run --local-execution --no-archive-upload 03_local_execution.js
//
// (The older `k6 run --out cloud` still exists in k6 v2.4 and streams the same way.)
// Dry run without an account:   k6 run 03_local_execution.js
// Target: QuickPizza on http://localhost:3333 (local only).
// Run for real on 2026-11-20: the run page shows "Local execution", the VUh, and the script/logs that were sent.

// --- keep
// Imports and the target. Already there, not typed.
import http from 'k6/http';
import { check, sleep } from 'k6';

// ---
// A local target is fine here, and so is a default.
// With --local-execution the script runs on this machine, which also means it
// can read this machine's environment variables like any local run.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';

// ---
// Same options as any local test. From `options.cloud` only the name and the
// project are used. A `distribution` would be ignored: there are no load zones,
// the one and only load generator is your computer.
export const options = {
  vus: 5,
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
  cloud: {
    name: 'k6 course - local execution',
    ...(__ENV.K6_PROJECT_ID ? { projectID: Number(__ENV.K6_PROJECT_ID) } : {}),
  },
};

// ---
// The journey. Name every request: the cloud groups results by the `name` tag,
// and a clear name is what you click on in the report.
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

// ---
// What leaves your machine with --local-execution:
//   the metrics           always, that is the point
//   the console logs      unless you add --no-cloud-logs
//   the script itself     as an archive, unless you add --no-archive-upload
// Use --no-archive-upload when the script or its data files hold something
// that must stay inside the company.
// The exit code is the same as for a local run: 99 when a threshold is crossed.
export function teardown() {
  console.log('local execution finished: load came from this machine, results are in Grafana Cloud');
}
