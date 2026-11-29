// The four lifecycle stages: init, setup, default, teardown
// Run:  k6 run --vus 2 --iterations 4 01_lifecycle.js
// Watch the order of the log lines and how many times each one appears.

// --- keep
// Imports are part of the init stage. They load once per virtual user.
import http from 'k6/http';
import exec from 'k6/execution';

// ---
// STAGE 1: init. Everything outside a function is init code.
// k6 runs it once for every virtual user (VU), plus a few extra times for
// setup, teardown and for reading the options (those show as "VU 0").
// So this log line appears more often than you expect. That is normal.
// Rule: no HTTP calls here. Init is for imports, options, reading files.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
console.log(`init: VU ${__VU} is loading the script`);

// ---
// The options object is also init code. k6 reads it before the test starts.
// Two VUs sharing four iterations is enough to see the lifecycle.
export const options = {
  vus: 2,
  iterations: 4,
};

// ---
// STAGE 2: setup. Runs ONCE, before any VU starts. HTTP is allowed here.
// A good first use: check the application is up. If it is not, stop now
// instead of producing a report full of connection errors.
// Whatever setup returns is handed to default and teardown. It must be
// plain data (it is copied as JSON), so no functions and no open sockets.
export function setup() {
  const res = http.get(`${BASE_URL}/ready`);
  if (res.status !== 200) {
    exec.test.abort(`QuickPizza is not ready at ${BASE_URL} (status ${res.status})`);
  }
  console.log('setup: application is ready');
  return { startedAt: Date.now(), baseUrl: BASE_URL };
}

// ---
// STAGE 3: the default function. This is the VU code. Each VU calls it
// again and again until the test ends. One call is one iteration.
// The argument is the object that setup returned.
// __VU is the VU number (starts at 1). __ITER is that VU's own iteration
// counter (starts at 0).
export default function (data) {
  const res = http.get(`${data.baseUrl}/api/quotes`);
  console.log(`default: VU ${__VU}, iteration ${__ITER}, status ${res.status}`);
}

// ---
// STAGE 4: teardown. Runs ONCE, after the last iteration. It gets the same
// setup data. Use it to clean up test data or to print a final note.
// Trap: if setup throws an error, teardown does not run.
export function teardown(data) {
  const seconds = (Date.now() - data.startedAt) / 1000;
  console.log(`teardown: the test took ${seconds.toFixed(1)} s`);
}
