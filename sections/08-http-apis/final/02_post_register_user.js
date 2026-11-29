// POST: register a user
// Run: k6 run 02_post_register_user.js
// API: POST /api/users {username,password} -> 201 {id,username}; 400 if the name is taken

// --- keep
// Imports and the base URL.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export default function () {
  // ---
  // A POST creates something, so it needs a body. Build the data as a plain object first.
  // The username must be new on every run or the server answers 400 "already taken".
  // VU number + iteration number + the clock is unique enough for now. The test data section does it properly.
  const user = {
    username: `student_${__VU}_${__ITER}_${Date.now()}`,
    password: 'Pizza-123!',
  };

  // ---
  // The body must be TEXT. JSON.stringify turns the object into JSON text.
  // The Content-Type header tells the server how to read that text.
  // This is the pair you type for almost every API call: stringify + Content-Type.
  const body = JSON.stringify(user);
  const params = { headers: { 'Content-Type': 'application/json' } };
  const res = http.post(`${BASE_URL}/api/users`, body, params);
  console.log(`register: ${res.status} ${res.body}`);

  // ---
  // Created is 201, not 200. Check the exact code the API promises, and check the
  // body gives back what we sent plus the new id. A status check alone proves little.
  check(res, {
    'register returns 201': (r) => r.status === 201,
    'response has an id': (r) => r.json('id') > 0,
    'username is echoed back': (r) => r.json('username') === user.username,
  });

  // ---
  // The classic mistake: passing the object itself. k6 then sends a FORM
  // (username=...&password=...), not JSON, and the API rejects it with 400.
  // Look at the error text. It is a JSON parser complaining about a form body.
  const wrong = http.post(`${BASE_URL}/api/users`, user);
  console.log(`object as body: ${wrong.status} ${wrong.body}`);

  // ---
  // The second mistake: sending the same user twice. Data that worked once fails
  // on the next iteration. This is why test data gets its own section.
  const again = http.post(`${BASE_URL}/api/users`, body, params);
  console.log(`same user again: ${again.status} ${again.body}`);
  check(again, { 'duplicate is rejected with 400': (r) => r.status === 400 });
}
