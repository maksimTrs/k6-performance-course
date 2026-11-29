// Options: vus, duration, iterations
// Run:  k6 run 02_options.js
// Then change the options block as the comments say and run again.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// With no options at all k6 runs 1 VU for 1 iteration. That is a syntax
// check, not a load test. Three options control how much work is done:
//   vus        how many virtual users run at the same time
//   duration   how long they keep going ('10s', '1m30s', '2h')
//   iterations a total number of runs, SHARED by all VUs
// Start with the most common pair: a number of users for a length of time.
export const options = {
  vus: 5,
  duration: '10s',
};

// ---
// The other style is a fixed amount of work: "run this 20 times".
// Trap: iterations is a total, not per VU. 5 VUs and 20 iterations means
// 20 runs in all, about 4 each, not 100.
// Trap: if you set both duration and iterations, the test stops at
// whichever comes first.
// To try it without editing the file, pass the numbers on the command
// line (the next lesson explains why that wins over the script):
//   k6 run --vus 5 --iterations 20 02_options.js
// In a script it would be:  export const options = { vus: 5, iterations: 20 };

// ---
// One iteration: one request, then one second of waiting.
// The sleep matters for the arithmetic. Each iteration takes about 1 s,
// so 5 VUs for 10 s gives about 50 iterations. Without the sleep the same
// 5 VUs would send thousands of requests.
export default function () {
  http.get(`${BASE_URL}/api/quotes`);
  sleep(1);
}

// ---
// After the run, read three lines of the summary:
//   iterations   how many times the default function finished
//   vus          how many users were active
//   http_reqs    how many requests were sent, and the rate per second
// Check them against your own arithmetic. If the numbers surprise you,
// the script is not doing what you think.
export function handleSummary(data) {
  const m = data.metrics;
  const line =
    `iterations=${m.iterations.values.count}  ` +
    `http_reqs=${m.http_reqs.values.count}  ` +
    `rate=${m.http_reqs.values.rate.toFixed(1)}/s  ` +
    `vus_max=${m.vus_max.values.max}\n`;
  return { stdout: line };
}
