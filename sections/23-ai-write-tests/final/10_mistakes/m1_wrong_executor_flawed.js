// Mistake 1  Wrong executor (FLAWED on purpose).
// The request was: "hold 20 requests per second on /api/delay for 15 seconds".
// The server answers in about 1 second. Run it and read http_reqs: it is not 20/s.
//   k6 run m1_wrong_executor_flawed.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// The AI read "20 per second" and wrote 20 virtual users. That is a CLOSED model:
// each VU waits for its answer before it sends again. With a 1 s response,
// 20 VUs give 20 requests per second only by luck. If the server slows to 2 s,
// the load silently halves, exactly when you wanted to keep the pressure on.
export const options = {
  vus: 20,
  duration: '15s',
  thresholds: { http_req_failed: ['rate<0.01'] },
};

// ---
// /api/delay/{seconds} is a QuickPizza test endpoint that waits before it answers.
// 2 seconds here plays the part of "the server got slow". Read http_reqs in the summary:
// about 10 per second, half of what was asked, and nothing in the output warns you.
export default function () {
  const res = http.get(`${BASE_URL}/api/delay/2`, { tags: { name: 'GET /api/delay/{s}' } });
  check(res, { 'status 200': (r) => r.status === 200 });
}
