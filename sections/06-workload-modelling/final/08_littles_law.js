// Little's law: checking your numbers on paper
//   N = X x (R + Z)
//   N = users in the system (VUs)       X = throughput (iterations per second)
//   R = response time (seconds)         Z = think time (seconds)
// Target: QuickPizza, GET /api/delay/0.2 (answers in 200 ms).
//
//   k6 run 08_littles_law.js
//   k6 run -e VUS=20 -e THINK=1.8 08_littles_law.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// The plan, on paper first. 10 users. The response takes 0.2 s, the user
// thinks for 0.8 s. So one loop is 1 s and each user makes 1 loop per second.
// Little's law says X = N / (R + Z) = 10 / 1.0 = 10 iterations per second.
// Write the expected number down BEFORE the run. Then let k6 confirm it.
const VUS = Number(__ENV.VUS || 10);
const THINK = Number(__ENV.THINK || 0.8);

// ---
// A closed model with a fixed number of VUs, because N in the formula is
// exactly that: the number of users inside the system.
export const options = {
  scenarios: {
    users: { executor: 'constant-vus', vus: VUS, duration: '20s' },
  },
};

// ---
// One request, then think time. R comes from the request, Z from the sleep.
export default function () {
  http.get(`${BASE}/api/delay/0.2`);
  sleep(THINK);
}

// ---
// handleSummary receives every metric at the end of the test.
// We take the measured X and R and put them into the formula.
// If the formula does not give back our VU count, something is off:
// a hidden sleep, errors that return fast, or a load generator that cannot keep up.
export function handleSummary(data) {
  const X = data.metrics.iterations.values.rate;
  const R = data.metrics.http_req_duration.values.avg / 1000;
  const N = X * (R + THINK);

  // ---
  // The same formula, turned around, answers the planning question:
  // "we need 50 iterations per second, how many VUs is that?"  N = X x (R + Z)
  const vusFor50 = Math.ceil(50 * (R + THINK));

  const lines = [
    '',
    "Little's law check",
    `  measured throughput X   = ${X.toFixed(2)} iterations/s`,
    `  measured response   R   = ${R.toFixed(3)} s`,
    `  think time          Z   = ${THINK.toFixed(3)} s`,
    `  N = X x (R + Z)         = ${N.toFixed(2)} users`,
    `  VUs we really ran       = ${VUS}`,
    `  difference              = ${(((N - VUS) / VUS) * 100).toFixed(1)} %`,
    `  VUs needed for 50 it/s  = ${vusFor50}`,
    '',
  ];
  return { stdout: lines.join('\n') };
}
