// Assignment 8.1 solution: make a POST
// Run: k6 run solution.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  scenarios: {
    register: { executor: 'per-vu-iterations', vus: 2, iterations: 3 },
  },
};

export default function () {
  // Unique per VU and iteration; the clock keeps it unique across runs. 32 characters max.
  const user = { username: `a81_${__VU}_${__ITER}_${Date.now()}`, password: 'Pizza-123!' };
  const params = { headers: { 'Content-Type': 'application/json' } };

  const res = http.post(`${BASE_URL}/api/users`, JSON.stringify(user), params);
  check(res, {
    'status is 201': (r) => r.status === 201,
    'id is a positive number': (r) => typeof r.json('id') === 'number' && r.json('id') > 0,
    'username matches': (r) => r.json('username') === user.username,
  });

  // Stretch: the same user again must be refused.
  const again = http.post(`${BASE_URL}/api/users`, JSON.stringify(user), params);
  check(again, {
    'duplicate gives 400': (r) => r.status === 400,
    'error says already taken': (r) => r.json('error') === 'username already taken',
  });
}
