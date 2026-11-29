// Assignment 8.3 solution: retrieve after creation, change, delete, confirm
// Run: k6 run solution.js
import http from 'k6/http';
import { check, fail } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: {
    lifecycle: { executor: 'per-vu-iterations', vus: 2, iterations: 5 },
  },
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

// One token per VU, kept between iterations.
let token = null;

function login() {
  const creds = { username: `a83_${__VU}_${Date.now()}`, password: 'Pizza-123!' };
  http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });
  const res = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
    headers: JSON_HEADERS,
  });
  if (res.status !== 200) fail(`login failed: ${res.status} ${res.body}`);
  return res.json('token');
}

export default function () {
  if (token === null) token = login();
  const headers = { ...JSON_HEADERS, Authorization: `Token ${token}` };
  const byId = { headers: headers, tags: { name: '/api/ratings/{id}' } };

  // 1. create
  const created = http.post(`${BASE_URL}/api/ratings`, JSON.stringify({ stars: 5, pizza_id: 1 }), {
    headers: headers,
  });
  if (!check(created, { 'created (201)': (r) => r.status === 201 }))
    fail(`create failed: ${created.status}`);
  const id = created.json('id');
  const url = `${BASE_URL}/api/ratings/${id}`;

  // 2. retrieve after creation
  const first = http.get(url, byId);
  check(first, {
    'retrieved (200)': (r) => r.status === 200,
    'same id, 5 stars, pizza 1': (r) =>
      r.json('id') === id && r.json('stars') === 5 && r.json('pizza_id') === 1,
  });

  // 3. change one field, 4. retrieve again
  const patched = http.patch(url, JSON.stringify({ stars: 1 }), byId);
  check(patched, { 'patched (200)': (r) => r.status === 200 });
  const second = http.get(url, byId);
  check(second, {
    'now 1 star, pizza untouched': (r) => r.json('stars') === 1 && r.json('pizza_id') === 1,
  });

  // 5. delete
  const deleted = http.del(url, null, byId);
  check(deleted, { 'deleted (204)': (r) => r.status === 204 });

  // 6. confirm it is gone. 404 is the expected answer, so tell k6.
  const gone = http.get(url, { ...byId, responseCallback: http.expectedStatuses(404) });
  check(gone, { 'gone (404)': (r) => r.status === 404 });
}
