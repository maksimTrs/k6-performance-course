// Mistake 2  No think time (FLAWED on purpose).
// The request was: "simulate 5 users browsing quotes for 10 seconds".
// Run it and read http_reqs: 5 "users" send thousands of requests per second.
//   k6 run m2_no_think_time_flawed.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Five VUs sounds small and safe.
export const options = {
  vus: 5,
  duration: '10s',
};

// ---
// There is no sleep. Each VU sends the next request the moment the last one returns.
// No person clicks like that. These are 5 tight loops, not 5 users: the result
// says nothing about 5 users, and on a shared environment it can hurt someone.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  check(res, { 'status 200': (r) => r.status === 200 });
}
