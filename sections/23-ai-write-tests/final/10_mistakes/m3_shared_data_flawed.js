// Mistake 3  Shared test data (FLAWED on purpose).
// The request was: "8 users from users.json each register once".
// Run it: one registration works, the other seven get 400 "already taken".
//   k6 run m3_shared_data_flawed.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// open() + JSON.parse in the init context runs once PER VU.
// Eight VUs means eight copies of the file in memory. With 8 rows nobody notices;
// with a 50 MB file and 500 VUs the load generator runs out of memory.
const users = JSON.parse(open('./data/users.json'));

export const options = {
  scenarios: { register: { executor: 'per-vu-iterations', vus: 8, iterations: 1 } },
  thresholds: { checks: ['rate==1'] },
};

// ---
// users[0]: every VU takes the SAME row. The AI wrote this because its example had one user.
// You are no longer testing 8 users. You are testing one user and seven error paths,
// and error paths are usually fast, so the response times look great.
export default function () {
  const user = users[0];
  const res = http.post(
    `${BASE_URL}/api/users`,
    JSON.stringify({ username: `${user.username}_${__ENV.RUN_ID || 'r1'}`, password: user.password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /api/users' } },
  );
  check(res, { 'registered (201)': (r) => r.status === 201 });
}
