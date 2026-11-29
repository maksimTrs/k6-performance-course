// Load plus faults: does it degrade or fall over
// Run:  bash k8s/chaos/run-load-with-fault.sh      (starts this script and injects the fault)
// Only the script, no fault:  k6 run 07_load_plus_faults.js
// The test has three acts: healthy, faulty, recovered. The load is the same in all three.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
const BASE = __ENV.BASE_URL || 'http://localhost:30333';
const RATE = Number(__ENV.RATE || 30);
const ACT = Number(__ENV.ACT_SECONDS || 20);

// ---
// One helper builds the same scenario three times. Only the name and the
// start time change. An arrival-rate executor is important here: when the
// service slows down, the load must NOT slow down with it.
function act(startSeconds) {
  return {
    executor: 'constant-arrival-rate',
    rate: RATE,
    timeUnit: '1s',
    duration: `${ACT}s`,
    startTime: `${startSeconds}s`,
    preAllocatedVUs: RATE,
    maxVUs: RATE * 10,
  };
}

// ---
// Three scenarios, one after the other. k6 tags every request with the
// scenario name, so we get separate numbers for each act for free.
// The shell script injects the fault exactly while "fault" runs.
const scenarios = {
  baseline: act(0),
  fault: act(ACT),
  recovery: act(ACT * 2),
};

// ---
// This is the definition of "degrades but does not fall over", in numbers.
// Healthy: fast and no errors. Under the fault: slower is allowed (we added
// 200 ms ourselves) but errors must stay low and nothing may hang.
// After the fault: back to the healthy numbers. A system that stays slow
// after the fault is gone has a second problem (queues, retries, pools).
const thresholds = {
  'http_req_duration{scenario:baseline}': ['p(95)<200'],
  'http_req_failed{scenario:baseline}': ['rate<0.01'],
  'http_req_duration{scenario:fault}': ['p(95)<1000'],
  'http_req_failed{scenario:fault}': ['rate<0.05'],
  'http_req_duration{scenario:recovery}': ['p(95)<200'],
  'http_req_failed{scenario:recovery}': ['rate<0.01'],
  // dropped iterations mean k6 ran out of VUs: the service was hanging
  dropped_iterations: ['count<10'],
};

// ---
// A short timeout on purpose. Without it a hanging request waits 60 seconds
// (the k6 default) and hides the failure inside one very slow request.
export const options = { scenarios, thresholds };
const params = { timeout: '3s', tags: { name: 'GET /api/quotes' } };

// ---
// The request itself is simple. The check counts wrong answers; the
// thresholds above decide pass or fail.
export default function () {
  const res = http.get(`${BASE}/api/quotes`, params);
  check(res, { 'status is 200': (r) => r.status === 200 });
}
