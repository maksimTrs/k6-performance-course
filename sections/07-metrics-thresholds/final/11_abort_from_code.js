// Aborting a test from code
// Thresholds stop a test because of a METRIC. Sometimes the script itself
// knows the run is pointless: the system is down, the login is broken.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 11_abort_from_code.js ; echo "exit code: $?"
//   k6 run -e BASE_URL=http://localhost:18099 11_abort_from_code.js ; echo "exit code: $?"   nothing listens there
//   k6 run -e BREAK_AFTER=20 11_abort_from_code.js ; echo "exit code: $?"                     errors start mid-test

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import exec from 'k6/execution';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const BREAK_AFTER = Number(__ENV.BREAK_AFTER || 0);

export const options = { vus: 4, duration: '15s' };

// ---
// Guard 1, in setup(): is the system there at all?
// exec.test.abort(reason) stops the whole test and k6 exits with code 108.
// 108 means "the script aborted". 99 means "a threshold failed".
// A pipeline can tell the two apart: 108 is usually an environment problem.
// Note: when setup aborts, teardown does not run. There is nothing to clean up yet.
export function setup() {
  const res = http.get(`${BASE}/ready`, { timeout: '5s' });
  if (res.status !== 200) {
    exec.test.abort(`target ${BASE} is not ready (status ${res.status}). Not starting the load.`);
  }
  return { startedAt: Date.now() };
}

// ---
// Each VU has its own copy of this variable. That is how k6 works:
// VUs do not share memory. So this counts errors in a row for ONE VU.
let errorsInARow = 0;

// ---
// BREAK_AFTER simulates an outage: after that many iterations of the test,
// we call an endpoint that always answers 500.
function callApi() {
  const broken = BREAK_AFTER > 0 && exec.scenario.iterationInTest >= BREAK_AFTER;
  return http.get(broken ? `${BASE}/api/status/500` : `${BASE}/api/quotes`);
}

// ---
// Guard 2, during the run. Five errors in a row and we stop everything.
// The reason text goes to the log, so write it for the person who reads
// the pipeline output at night: what happened and where.
export default function () {
  const res = callApi();
  const ok = check(res, { 'status is 200': (r) => r.status === 200 });
  errorsInARow = ok ? 0 : errorsInARow + 1;
  if (errorsInARow >= 5) {
    exec.test.abort(`VU ${exec.vu.idInTest}: 5 errors in a row, last status ${res.status}. Stopping.`);
  }

  // ---
  // fail() is the small brother. It ends only THIS iteration with an error.
  // The VU starts its next iteration and the test goes on.
  // Use fail() when the rest of the iteration makes no sense,
  // and abort() when the rest of the TEST makes no sense.
  if (!ok) {
    fail(`iteration stopped: status ${res.status}`);
  }
  sleep(0.2);
}

// ---
// After an abort in the default function, teardown() still runs.
// So cleanup code is safe here, even when the test ends early.
export function teardown(data) {
  console.log(`teardown ran after ${((Date.now() - data.startedAt) / 1000).toFixed(1)} s`);
}
