// --once and --scenario: run one thing without editing the file
// Run:
//   k6 run 09_once_and_scenario.js                     both scenarios, about 10 s
//   k6 run --scenario order 09_once_and_scenario.js    only "order"
//   k6 run --scenario browse,order 09_once_and_scenario.js
//   k6 run --once 09_once_and_scenario.js              an error; read it
//   k6 run --once --scenario order 09_once_and_scenario.js   1 VU, 1 iteration

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// ---
// A real test file describes several kinds of users. Each kind is a
// scenario: a name, an executor (how VUs are scheduled), and "exec", the
// name of the function those VUs run. Workload modelling covers them in full.
// Here: 3 users browse while 2 users order, for 10 seconds.


// ---
// The function for the "browse" scenario. It must be exported, and its
// name must match "exec" above.


// ---
// The function for the "order" scenario.


// ---
// The old way to work on one scenario was to comment the others out, and
// then forget to put them back before the commit.
// k6 v2.3 added two flags so the file stays untouched.
//   --scenario order   runs only the scenarios you name (comma-separated).
//                      A name that does not exist is an error that lists
//                      the real names. You never get a silent empty test.
//   --once             1 VU and 1 iteration. The fastest "does my script
//                      still work" run. It replaces --vus 1 --iterations 1.

// ---
// The trap: --once runs ONE scenario. This file has two, so
//   k6 run --once 09_once_and_scenario.js
// stops with "--once can run only with a single scenario".
// Name the one you want:
//   k6 run --once --scenario order 09_once_and_scenario.js
// k6 then turns "order" into 1 iteration for 1 VU and ignores its
// executor, VUs and duration. Thresholds and checks still apply.
// In a script with no scenarios block, --once needs nothing else.
