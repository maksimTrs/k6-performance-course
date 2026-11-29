// Demo: averages lie: percentiles, p95, p99, tail latency
// Run:  k6 run 03_averages_lie.js
// 9 of every 10 requests are fast. 1 is slow. Look at what the average
// says, then at what the percentiles say.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A small fixed amount of work: 5 users share 200 requests.
// summaryTrendStats chooses which statistics the summary prints for
// response times. The default list has no p(99), so ask for it.


// ---
// QuickPizza has a helper endpoint, /api/delay/<seconds>, that waits and
// then answers. Use it to build a known mix: every 10th request takes
// 2 seconds, all the others take 20 milliseconds.
// exec.scenario.iterationInTest numbers the iterations 0, 1, 2 ... across
// all VUs, so exactly 20 of the 200 requests are slow.


// ---
// Print the numbers side by side, with what each one claims.


// ---
// What to take away:
//   - An average needs every value to be similar. Response times are not:
//     most are fast and a few are very slow (a long tail).
//   - A percentile is a promise about a share of users. "p95 = 300 ms"
//     means 95 % of requests took 300 ms or less.
//   - One page load makes many requests. If 1 % of requests are slow and
//     a page needs 20 of them, about 18 % of page views contain a slow
//     one (1 - 0.99^20). The tail is what users feel.
//   - Thresholds in this course are written on p95 or p99, never on avg.
