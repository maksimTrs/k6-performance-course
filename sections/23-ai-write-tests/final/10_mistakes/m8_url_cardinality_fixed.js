// Mistake 8  One metric series per URL (FIXED).
// One name per endpoint, however many ids go through it.
//   k6 run --out json=m8_fixed.json m8_url_cardinality_fixed.js
//   grep -o '"name":"[A-Z]* /[^"]*"' m8_fixed.json | sort -u          -> 2 names
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const HEADERS = { 'Content-Type': 'application/json', Authorization: `Token ${__ENV.TOKEN || 'abcdef0123456789'}` };

export const options = {
  vus: 2,
  iterations: 20,
  // ---
  // The threshold names the route template. Now it has data: 20 samples.
  // The count threshold proves it: a threshold on a tag nobody sets would fail here.
  thresholds: {
    'http_req_duration{name:GET /api/ratings/{id}}': ['p(95)<300'],
    'http_reqs{name:GET /api/ratings/{id}}': ['count>=20'],
  },
};

// ---
// Set the `name` tag yourself to the ROUTE, with a placeholder where the id goes.
// The URL still carries the real id; only the label on the metric is shared.
export default function () {
  const created = http.post(`${BASE_URL}/api/ratings`, JSON.stringify({ pizza_id: 1, stars: 5 }), {
    headers: HEADERS,
    tags: { name: 'POST /api/ratings' },
  });
  if (!check(created, { 'rating created': (r) => r.status === 201 })) return;

  // ---
  // Same rule for ids in query strings (?page=7) and for user names in paths.
  // In a framework, put the name next to the path in the client, so a test author cannot forget it.
  const res = http.get(`${BASE_URL}/api/ratings/${created.json('id')}`, {
    headers: HEADERS,
    tags: { name: 'GET /api/ratings/{id}' },
  });
  check(res, { 'rating read': (r) => r.status === 200 });
}
