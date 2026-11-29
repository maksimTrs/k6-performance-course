// Sleep and think time; random think time
// Run:  k6 run 07_sleep_think_time.js
// Then: k6 run -e THINK=none 07_sleep_think_time.js   and compare http_reqs.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

export const options = { vus: 5, duration: '10s' };

// ---
// A real person reads the page before the next click. That pause is
// called think time. A VU with no pause is not a user. It is a tight loop
// that sends requests as fast as the server answers.
// THINK=none switches the pauses off so you can see the difference.
const THINK = __ENV.THINK || 'random';

// ---
// A fixed sleep(1) has a problem. All VUs start together, wait exactly
// one second and fire again together. The server sees waves of requests
// with quiet gaps between them. Real traffic is spread out.
// A random pause between a minimum and a maximum breaks the waves.
// Math.random() gives a number from 0 up to 1.
function thinkTime(minSeconds, maxSeconds) {
  if (THINK === 'none') return;
  sleep(minSeconds + Math.random() * (maxSeconds - minSeconds));
}

// ---
// A small user journey: look at the quotes, then look at the doughs.
// The user reads for 1 to 3 seconds after each step.
export default function () {
  http.get(`${BASE_URL}/api/quotes`);
  thinkTime(1, 3);

  http.get(`${BASE_URL}/api/doughs`, params);
  thinkTime(1, 3);
}

// ---
// The arithmetic to do before every test. One iteration here takes about
// 4 s on average (two pauses of about 2 s; the requests take milliseconds).
//   iterations per second = VUs / iteration time = 5 / 4  = about 1.25
//   requests per second   = 1.25 x 2 requests           = about 2.5
// With THINK=none the same 5 VUs send thousands of requests per second.
// Same VU count, a completely different load. This is why "we tested with
// 500 users" means nothing unless you also say what the think time was.

// ---
// Where sleep does NOT belong: in tests that drive a fixed request rate
// (the arrival-rate executors of workload modelling). There the executor sets the
// pace and a sleep only ties up VUs.
export function handleSummary(data) {
  const reqs = data.metrics.http_reqs.values;
  return {
    stdout: `think=${THINK}  http_reqs=${reqs.count}  rate=${reqs.rate.toFixed(1)}/s\n`,
  };
}
