// Section 5 assignment, solution part 2: find the limit
// Run:  docker restart quickpizza-limited
//       k6 run -e BASE_URL=http://localhost:3343 solution_find_limit.js ; echo "exit code: $?"

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3343';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// ---
// The ramp from the brief: 10 to 400 requests per second in 4 minutes.
// Keep the numbers in constants so the report can use them.
const START_RATE = 10;
const END_RATE = 400;
const RAMP_SECONDS = 240;

// ---
// "Broken" comes from the baseline. On the build box the load test gave
// a p95 of about 97 ms on the one-CPU copy, so five times that, rounded,
// is 500 ms. Put YOUR number here. It can be overridden for a quick try.
const P95_LIMIT_MS = Number(__ENV.P95_LIMIT_MS || 500);

export const options = {
  scenarios: {
    find_limit: {
      executor: 'ramping-arrival-rate',
      startRate: START_RATE,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 600,
      stages: [{ duration: `${RAMP_SECONDS}s`, target: END_RATE }],
    },
  },
  // ---
  // Both rules stop the test. delayAbortEval keeps the first seconds,
  // when there are only a few samples, from ending the run.
  thresholds: {
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '10s' }],
    http_req_duration: [{ threshold: `p(95)<${P95_LIMIT_MS}`, abortOnFail: true, delayAbortEval: '10s' }],
  },
};

// ---
// One request, one check, no sleep. The executor sets the pace.
export default function () {
  const body = JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false });
  const res = http.post(`${BASE_URL}/api/pizza`, body, { headers });
  check(res, { 'pizza: status 200': (r) => r.status === 200 });
}

// ---
// The rate at the stop is a point on a straight line.
// Print one line that is easy to copy into the table in the brief.
export function handleSummary(data) {
  const seconds = Math.min(data.state.testRunDurationMs / 1000, RAMP_SECONDS);
  const rate = START_RATE + ((END_RATE - START_RATE) * seconds) / RAMP_SECONDS;
  const m = data.metrics;
  const dropped = m.dropped_iterations ? m.dropped_iterations.values.count : 0;
  const row =
    `| stopped after ${seconds.toFixed(0)} s | ${rate.toFixed(0)} req/s | ` +
    `${(m.http_req_failed.values.rate * 100).toFixed(2)} % errors | ` +
    `p95 ${m.http_req_duration.values['p(95)'].toFixed(0)} ms | ${dropped} dropped |\n`;
  return { stdout: row };
}
