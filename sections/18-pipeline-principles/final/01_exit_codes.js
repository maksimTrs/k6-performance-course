// Exit codes: 0, 99, 107 and friends
//
// A pipeline does not read your summary. It reads ONE number: the exit code of
// `k6 run`. This file can end in every exit code you will meet, on purpose.
//
//   k6 run -e MODE=pass 01_exit_codes.js ; echo "exit code: $?"
//   ./01_exit_codes_run_all.sh                 # runs every mode and prints a table
//
// Exit codes 97 (cloud test run failed) and 98 (cloud lost track of the run) only come from
// Grafana Cloud runs, so this file cannot produce them on a laptop.
//
// Target: QuickPizza on http://localhost:3333 (local only).

// --- keep
// Imports and the two settings every mode shares.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const MODE = __ENV.MODE || 'pass';
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Exit code 99: a threshold was crossed.
// This is the code a performance gate is built on.
// We ask for a p95 under 20 ms and then call an endpoint that takes 50 ms,
// so the threshold must fail. In every other mode the limit is a relaxed 2 s.
const thresholds =
  MODE === 'threshold'
    ? { http_req_duration: ['p(95)<20'] }
    : MODE === 'bad_threshold'
      ? { http_req_duration: ['p(95)<<20'] } // exit code 104: k6 cannot parse "<<"
      : { http_req_duration: ['p(95)<2000'] };

// ---
// Exit codes 100 and 101: setup() or teardown() ran out of time.
// The default limit is 60 s. We shrink it to 1 s only for the two timeout modes.
// In real life this is a slow login or a slow data seed, not a slow test.
export const options = {
  vus: 1,
  iterations: 3,
  thresholds,
  setupTimeout: MODE === 'setup_timeout' ? '1s' : '60s',
  teardownTimeout: MODE === 'teardown_timeout' ? '1s' : '60s',
};

// ---
// Exit code 107: a script exception.
// Code in the init context (outside any function) runs before the test starts.
// An error here means nothing was tested at all: a typo, a missing file, a bad import.
if (MODE === 'init_exception') {
  throw new Error('boom in the init context');
}

// ---
// setup() runs once before the load. Two ways it can end the run:
// it is too slow (100), or it throws (107).
export function setup() {
  if (MODE === 'setup_timeout') sleep(3);
  if (MODE === 'setup_throw') throw new Error('setup could not log in');
}

// ---
// Two ways to stop the run from inside the script.
// exec.test.abort() stops right now: exit code 108. Use it when going on makes no sense.
// exec.test.fail() lets the test finish and then marks it failed: exit code 110.
function stopIfAsked() {
  if (MODE === 'abort') exec.test.abort('the app answered with the wrong version');
  if (MODE === 'fail') exec.test.fail('business rule broken: order total was negative');
}

// ---
// The test itself. Two things here that people expect to fail the run, and what really happens:
//   a failed check          -> exit code 0. Checks never change the exit code on their own.
//   an exception in a VU    -> exit code 0. k6 logs it, ends that iteration, starts the next one.
// Only a threshold (99) or exec.test.fail() (110) turns results into a failed run.
export default function () {
  const res = http.get(`${BASE_URL}/api/delay/0.05`);

  check(res, {
    'status is 200': (r) => (MODE === 'check_fail' ? r.status === 999 : r.status === 200),
  });

  if (MODE === 'iteration_throw') throw new Error('one iteration blew up');

  stopIfAsked();
}

// ---
// teardown() runs once after the load. Too slow here is exit code 101.
// The load already finished, so the numbers are fine, but the pipeline still goes red.
export function teardown() {
  if (MODE === 'teardown_timeout') sleep(3);
}
