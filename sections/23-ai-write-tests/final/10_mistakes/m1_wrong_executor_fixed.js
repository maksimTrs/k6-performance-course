// Mistake 1  Wrong executor (FIXED).
// Same request: "hold 20 requests per second for 15 seconds".
//   k6 run m1_wrong_executor_fixed.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A rate is an OPEN model, so the executor is constant-arrival-rate.
// k6 starts 20 iterations every second and adds VUs when answers are slow.
// VUs needed = rate x response time = 20 x 2 s = 40, plus headroom.
export const options = {
  scenarios: {
    steady_rate: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '15s',
      preAllocatedVUs: 50,
      maxVUs: 100,
    },
  },
  // ---
  // dropped_iterations is the proof that the rate was really applied.
  // If k6 runs out of VUs it drops iterations instead of slowing down quietly.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    dropped_iterations: ['count==0'],
  },
};

// ---
// Same slow endpoint as the flawed file. Now http_reqs stays at 20 per second
// even though each answer takes 2 seconds.
export default function () {
  const res = http.get(`${BASE_URL}/api/delay/2`, { tags: { name: 'GET /api/delay/{s}' } });
  check(res, { 'status 200': (r) => r.status === 200 });
}
