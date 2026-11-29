// Demo: virtual users, iterations, requests per second
// Run:  k6 run 04_vus_iterations_rps.js
//       k6 run -e VUS=10 -e THINK=1 04_vus_iterations_rps.js
//       k6 run -e VUS=10 -e THINK=0.25 04_vus_iterations_rps.js
// Predict the request rate on paper first, then let k6 measure it.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Three words, three different things:
//   virtual user (VU)  one simulated person, running the script in a loop
//   iteration          one pass through the default function
//   request            one HTTP call; an iteration can make several
// The two numbers you choose are the VU count and the think time.
const VUS = Number(__ENV.VUS || 5);
const THINK = Number(__ENV.THINK || 1); // seconds of pause per iteration
const REQUESTS_PER_ITERATION = 2;

export const options = { vus: VUS, duration: '10s' };

// ---
// One iteration: two requests, then the pause.
// /api/quotes and /api/names answer in about a millisecond, so the
// iteration time is almost exactly the think time.
export default function () {
  http.get(`${BASE_URL}/api/quotes`);
  http.get(`${BASE_URL}/api/names`);
  sleep(THINK);
}

// ---
// The formula. It works for any closed test (a fixed number of VUs):
//   iterations per second = VUs / time for one iteration
//   requests per second   = iterations per second x requests per iteration
// "time for one iteration" is think time PLUS response time. When the
// server gets slower, the same VUs produce FEWER requests. Remember that
// sentence. Workload modelling is built on it.
export function handleSummary(data) {
  const m = data.metrics;
  const responseTime = (m.http_req_duration.values.avg * REQUESTS_PER_ITERATION) / 1000;
  const predicted = (VUS / (THINK + responseTime)) * REQUESTS_PER_ITERATION;
  const lines = [
    '',
    `${VUS} VUs, ${THINK} s think time, ${REQUESTS_PER_ITERATION} requests per iteration`,
    `  predicted  ${VUS} / ${(THINK + responseTime).toFixed(3)} s x ${REQUESTS_PER_ITERATION} = ${predicted.toFixed(1)} requests per second`,
    `  measured   ${m.http_reqs.values.rate.toFixed(1)} requests per second`,
    `  iterations ${m.iterations.values.count} in 10 s`,
    '',
  ];
  return { stdout: lines.join('\n') };
}

// ---
// The mistake this lesson prevents: "the site has 10,000 users, so I need
// 10,000 VUs". Users are not requests. 10,000 people who each click once
// a minute send about 170 requests per second. Size a test from the
// request rate you need, then work back to VUs with the formula.
