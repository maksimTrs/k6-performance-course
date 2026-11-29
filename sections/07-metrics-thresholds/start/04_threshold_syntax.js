// Threshold syntax: percentiles, several conditions, abortOnFail, delayAbortEval
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 04_threshold_syntax.js ; echo "exit code: $?"
//   k6 run -e SLOW=1 04_threshold_syntax.js ; echo "exit code: $?"     the abort stops the run early

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter, Gauge } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const SLOW = __ENV.SLOW === '1';

const orders = new Counter('orders');
const queueDepth = new Gauge('queue_depth');

// ---
// Each metric TYPE has its own aggregations. Using the wrong one is an error.
//   Trend:   avg, min, max, med, p(N)      N can be any percentile: p(99.9)
//   Rate:    rate                          a number from 0 to 1, so 1% is 0.01
//   Counter: count, rate                   total, or per second
//   Gauge:   value                         the last value
// Operators: <  <=  >  >=  ==  !=


// ---
// Several rules on one metric: all of them must hold.
// One percentile alone can be cheated. p(95) says nothing about the worst 5%.
// So we pin the middle (med), the tail (p95, p99) and the worst case (max).


// ---
// The long form is an object. It adds two switches.
// abortOnFail: stop the whole test as soon as this rule is broken.
//   There is no point in hammering a system for an hour when it is down.
// delayAbortEval: do not judge during the first seconds. Early on there are
//   only a few samples and a cold system, so one slow request would kill the run.


// ---
// Short and long form can sit side by side in the same list.


// ---
// SLOW=1 switches to an endpoint that takes one second, so the breaker trips.
// Watch the clock: the test is planned for 20 s but stops soon after 5 s.
// The exit code is 99 again, the same as any failed threshold.
