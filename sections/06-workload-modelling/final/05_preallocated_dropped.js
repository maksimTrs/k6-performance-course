// preAllocatedVUs, maxVUs and dropped iterations
// Target: the local delay server, /work?ms=500 (every answer takes half a second).
// We ask for 40 iterations per second.
//
//   k6 run -e PRE=5  -e MAX=5  05_preallocated_dropped.js   too few VUs: dropped iterations
//   k6 run -e PRE=5  -e MAX=30 05_preallocated_dropped.js   k6 adds VUs in the middle of the test
//   k6 run -e PRE=25 -e MAX=25 05_preallocated_dropped.js   sized correctly

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';

const BASE = __ENV.DELAY_URL || 'http://localhost:18030';
const PRE = Number(__ENV.PRE || 5);
const MAX = Number(__ENV.MAX || PRE);

// ---
// How many VUs does an arrival rate need? Use this rule:
//   VUs needed = rate per second x iteration duration in seconds
// 40 per second x 0.5 s = 20 VUs busy at any moment. Add headroom: 25.
// We print the sum in setup(), so the number on screen is never a guess.
// (A console.log out here would print once for every VU. setup runs once.)
const RATE = 40;
const ITERATION_SECONDS = 0.5;

export function setup() {
  http.get(`${BASE}/admin/reset`);
  console.log(`need about ${RATE * ITERATION_SECONDS} VUs, have preAllocatedVUs=${PRE} maxVUs=${MAX}`);
}

// ---
// preAllocatedVUs are created BEFORE the test starts. They cost nothing later.
// maxVUs is a ceiling. If k6 runs out, it creates more VUs during the test,
// up to maxVUs. Creating a VU takes CPU and time, right when you need it least.
// So: size preAllocatedVUs properly and treat maxVUs as a safety net.
const orders = {
  executor: 'constant-arrival-rate',
  rate: RATE,
  timeUnit: '1s',
  duration: '15s',
  preAllocatedVUs: PRE,
  maxVUs: MAX,
};

// ---
// dropped_iterations counts iterations k6 wanted to start but could not,
// because no VU was free. Each one is load you planned and did not send.
// A dropped iteration means one of two things: the load generator is too
// small, or the system is so slow that all VUs are stuck waiting.
// Make it a threshold, so a test that sent less load cannot pass quietly.
export const options = {
  scenarios: { orders },
  thresholds: {
    dropped_iterations: ['count==0'],
    http_req_duration: ['p(95)<800'],
  },
};

// ---
// The server counts how many requests were in flight at the same moment.
// That number is the VU need, measured from the other side.
// With too few VUs it can never be higher than the VUs we had.
export function teardown() {
  const s = http.get(`${BASE}/admin/stats`).json();
  console.log(`server saw at most ${s.max_in_flight} requests at the same time`);
}

// ---
// The iteration: one slow request. Nothing else.
// Watch the progress bar while it runs. It shows active VUs and the rate
// k6 really reaches, for example "10.00 iters/s" when we asked for 40.
export default function () {
  http.get(`${BASE}/work?ms=500`);
}
