// Coordinated omission, shown with a real run
// Target: the local delay server, endpoint /work?ms=20 (answers in 20 ms).
// In setup() we schedule ONE stall: 8 s into the test the server freezes for 6 s.
// The plan in both runs: 100 requests per second for 24 s = 2400 requests.
//
//   k6 run -e MODEL=closed 02_coordinated_omission.js
//   k6 run -e MODEL=open   02_coordinated_omission.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE = __ENV.DELAY_URL || 'http://localhost:18030';
const MODEL = __ENV.MODEL || 'closed';

// ---
// A counter for requests that took longer than one second.
// The built-in summary shows percentiles. This counter shows how MANY
// requests felt the freeze, which is the number the two runs disagree on.
const slowRequests = new Counter('slow_requests_over_1s');

// ---
// Closed: 10 VUs. Each loop is 20 ms of work plus 80 ms of sleep = 100 ms.
// 10 VUs x 10 loops per second = 100 requests per second, on a healthy server.
// Open: 100 new iterations per second, no matter what the server does.
// A 6 s freeze at 100 per second can hold 600 requests at once,
// so the open run needs about 600 VUs ready. We allocate 700.
const scenarios = {
  closed: { executor: 'constant-vus', vus: 10, duration: '24s' },
  open: {
    executor: 'constant-arrival-rate',
    rate: 100,
    timeUnit: '1s',
    duration: '24s',
    preAllocatedVUs: 700,
    maxVUs: 700,
  },
};

// ---
// Pick one scenario. Show p(99) and max as well as p(95):
// coordinated omission hides in the tail of the distribution.
export const options = {
  scenarios: { load: scenarios[MODEL] },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

// ---
// Schedule the freeze. after_ms counts from now, and setup runs just before
// the load starts, so the freeze covers seconds 8 to 14 of the test.
export function setup() {
  http.get(`${BASE}/admin/reset`);
  http.get(`${BASE}/admin/stall?after_ms=8000&for_ms=6000`);
}

// ---
// The request. In the closed run a VU that is stuck in the freeze cannot
// send its next request. Those missing requests are never measured.
// The load generator and the server slowed down TOGETHER: coordinated omission.
export default function () {
  const res = http.get(`${BASE}/work?ms=20`);
  if (res.timings.duration > 1000) {
    slowRequests.add(1);
  }
  if (MODEL === 'closed') {
    sleep(0.08);
  }
}

// ---
// Ask the server for the facts: how many requests arrived, and how many
// of them it held during the freeze. Compare with the plan of 2400.
export function teardown() {
  const s = http.get(`${BASE}/admin/stats`).json();
  console.log(`plan=2400 requests  server received=${s.received}  held by the freeze=${s.held_by_stall}`);
}
