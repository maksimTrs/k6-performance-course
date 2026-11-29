// Thresholds: pass or fail
// A threshold is a rule on a metric. If the rule is broken, the test FAILS
// and k6 exits with code 99. That exit code is what a pipeline reads.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 03_thresholds_pass_fail.js ; echo "exit code: $?"
//   k6 run -e P95_MS=5 03_thresholds_pass_fail.js ; echo "exit code: $?"

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// The limit comes from an environment variable with a default.
// So we can make the same script pass and fail without editing it.


// ---
// thresholds is a map: metric name -> list of rules.
// A rule is a short expression: <aggregation> <operator> <value>.
// The two rules every test should start with:
//   errors:  less than 1% of requests may fail
//   speed:   95% of requests must finish under the limit
// A third rule guards the test itself: it must have done enough work.
// A run with 3 requests can be "fast" by luck.


// ---
// The load itself: ask for a pizza, rate it, pause, repeat.
// Notice there is no "if slow then fail" in the test code.
// The script only produces measurements. The thresholds judge them at the end.


// ---
// Without thresholds k6 exits with 0 even when every request failed.
// A test with no thresholds cannot fail, so it cannot protect anything.
// Read the summary top to bottom: the THRESHOLDS block comes first,
// with a green tick or a red cross for every rule.
