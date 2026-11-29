// Breakpoint test: find the limit, abort on threshold
// Run:  k6 run -e BASE_URL=http://localhost:3343 05_breakpoint.js ; echo "exit code: $?"
// A breakpoint test asks: at how many requests per second does this
// system stop meeting its targets? Raise the load slowly with no upper
// plan and let k6 stop the test at the moment the targets are missed.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// The ramp, as numbers we can reuse in the report at the bottom.
const START_RATE = 10; // requests per second at the start
const END_RATE = 310; // requests per second at the end of the ramp
const RAMP_SECONDS = 150;

// ---
// To find a limit in requests per second we must CONTROL requests per
// second. Plain VUs cannot do that: when the server slows down, each VU
// waits longer and sends less, so the load drops exactly when it should
// rise. The ramping-arrival-rate executor starts a set number of
// iterations per second whatever the server does. The next section explains it
// in full. For now read it as "a ramp in requests per second".


      // ---
      // The executor needs VUs to carry the requests. preAllocatedVUs are
      // created before the test starts. maxVUs is the ceiling k6 may grow
      // to when replies get slow. If k6 runs out of VUs it prints a
      // warning and counts "dropped_iterations": requests it wanted to
      // send but could not.


  // ---
  // The thresholds define "broken": more than 1 % errors, or a p95 above
  // 1 second. A threshold can be an object instead of a string, and then
  // it can carry abortOnFail: stop the whole test when this is crossed.
  // delayAbortEval gives the test 10 seconds before the rule can fire, so
  // one slow request at the very start does not end everything.


// ---
// One request per iteration and NO sleep. With an arrival-rate executor
// the executor sets the pace. A sleep here would only keep VUs busy.
// We use the expensive call: the limit of a system is the limit of its
// slowest important operation.


// ---
// Work out the rate at the moment k6 stopped. The ramp is a straight
// line, so the rate at any second is start + slope x elapsed time.
// handleSummary receives the test duration in data.state.
// Returning 'stdout' replaces the normal summary, so print the few lines
// that matter for this test type.


// ---
// What the number means. k6 stops shortly AFTER the limit, because the
// thresholds look at the whole run so far and need some bad data before
// they turn. The usable capacity is below the stop rate. A common rule:
// plan for about 70 to 80 % of the breakpoint, then confirm that level
// with a load test. Exit code 99 is the expected result of this test.
// Never run this against production or anything you do not own.
