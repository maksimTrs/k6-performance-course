// Mistake 2  No think time (FIXED).
// Same request: "simulate 5 users browsing quotes for 10 seconds".
//   k6 run m2_no_think_time_fixed.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  vus: 5,
  duration: '10s',
  thresholds: { http_req_failed: ['rate<0.01'] },
};

// ---
// A helper for a random pause. Random, because five users who all wait exactly
// 2 seconds click at the same instant forever, and real users do not move in step.
function think(min, max) {
  sleep(min + Math.random() * (max - min));
}

// ---
// One request, then the user reads for 1 to 3 seconds. Now 5 VUs make about
// 2 to 3 requests per second in total, which is what 5 people really do.
// If you want a request RATE instead of users, do not delete the sleep:
// change the executor (mistake 1).
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  check(res, { 'status 200': (r) => r.status === 200 });
  think(1, 3);
}
