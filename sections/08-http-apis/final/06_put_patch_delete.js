// PUT, PATCH and DELETE
// Run: k6 run 06_put_patch_delete.js
// Uses QuickPizza ratings: /api/ratings/{id}. We create one rating, change it two ways,
// delete it, and prove it is gone.

// --- keep
// Imports, the URL, and a setup() that registers a user and logs in once.
// What setup() returns is handed to the default function as "data".
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function setup() {
  const creds = { username: `crud_${Date.now()}`, password: 'Pizza-123!' };
  http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });
  const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
    headers: JSON_HEADERS,
  });
  return { token: login.json('token') };
}

export default function (data) {
  // --- keep
  // Create one rating to work on. We tag every /api/ratings/{id} call with one name.
  const auth = {
    headers: { ...JSON_HEADERS, Authorization: `Token ${data.token}` },
    tags: { name: '/api/ratings/{id}' },
  };
  const created = http.post(
    `${BASE_URL}/api/ratings`,
    JSON.stringify({ stars: 5, pizza_id: 1 }),
    auth,
  );
  const url = `${BASE_URL}/api/ratings/${created.json('id')}`;
  console.log(`created: ${created.status} ${created.body.trim()}`);

  // ---
  // PUT replaces the WHOLE resource. You send every field, even the ones that did not change.
  // Leave a field out of a PUT and an API can reset it or answer 400.
  const put = http.put(url, JSON.stringify({ stars: 4, pizza_id: 1 }), auth);
  console.log(`PUT: ${put.status} ${put.body.trim()}`);
  check(put, { 'PUT 200, stars now 4': (r) => r.status === 200 && r.json('stars') === 4 });

  // ---
  // PUT is idempotent: sending the same PUT twice leaves the same state as sending it once.
  // That is why a client may safely retry a PUT after a timeout. A POST it may not.
  const putAgain = http.put(url, JSON.stringify({ stars: 4, pizza_id: 1 }), auth);
  check(putAgain, { 'same PUT again, same result': (r) => r.json('stars') === 4 });

  // ---
  // PATCH changes only the fields you send. Here just the stars.
  // pizza_id is not in the body and must come back untouched.
  const patch = http.patch(url, JSON.stringify({ stars: 2 }), auth);
  console.log(`PATCH: ${patch.status} ${patch.body.trim()}`);
  check(patch, {
    'PATCH 200, stars 2, pizza kept': (r) => r.json('stars') === 2 && r.json('pizza_id') === 1,
  });

  // ---
  // DELETE removes it. The function is http.del because "delete" is a reserved word.
  // Success is 204 No Content: a good answer with NO body. k6 gives you null there,
  // so calling del.json() would throw.
  const del = http.del(url, null, auth);
  console.log(`DELETE: ${del.status} body=${del.body}`);
  check(del, { 'DELETE 204, no body': (r) => r.status === 204 && !r.body });

  // ---
  // Prove it is gone. Here a 404 is the answer we WANT, so we say so with
  // expectedStatuses: this request does not count in http_req_failed.
  const gone = http.get(url, { ...auth, responseCallback: http.expectedStatuses(404) });
  check(gone, { 'GET after delete is 404': (r) => r.status === 404 });
}
