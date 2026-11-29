// Token login and authenticated requests
// Run: k6 run 04_token_login_auth.js
// API: POST /api/users/token/login {username,password} -> 200 {token}; 401 on bad credentials
//      Protected endpoints want the header  Authorization: Token <token>

// --- keep
// Imports, base URL and a JSON header we reuse.
import http from 'k6/http';
import { check, fail } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// --- keep
// Two iterations, so we can see the token being reused the second time.
export const options = { vus: 1, iterations: 2 };

// ---
// A variable outside the default function belongs to ONE virtual user and survives
// between its iterations. We keep the token here so each VU logs in once, like a
// real user who stays signed in. Logging in on every iteration would load-test the
// login endpoint, not the shop.
let token = null;

function registerAndLogin() {
  // ---
  // Register a fresh user, then log in with the same credentials.
  // The login response carries the token. That is correlation again: read it, keep it.
  const creds = { username: `auth_${__VU}_${Date.now()}`, password: 'Pizza-123!' };
  http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });
  const res = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
    headers: JSON_HEADERS,
  });
  if (!check(res, { 'login returns 200': (r) => r.status === 200 })) {
    fail(`login failed: ${res.status} ${res.body}`);
  }
  console.log(`VU ${__VU} logged in, token starts with ${res.json('token').slice(0, 4)}...`);
  return res.json('token');
}

export default function () {
  // ---
  // First, see what "not logged in" looks like. No Authorization header gives 401.
  // Knowing the failure helps you recognise an expired token in a long test.
  const anonymous = http.get(`${BASE_URL}/api/ratings`);
  check(anonymous, { 'no token gives 401': (r) => r.status === 401 });

  // ---
  // Log in only when this VU has no token yet. Iteration 0 logs in, iteration 1 reuses.
  if (token === null) {
    token = registerAndLogin();
  } else {
    console.log(`VU ${__VU} iteration ${__ITER}: reusing the token`);
  }

  // ---
  // The token goes in the Authorization header. QuickPizza's scheme word is "Token".
  // Many APIs use "Bearer" instead. The scheme is part of the contract, so read the docs.
  // Trap: never print a whole token in a real project. Logs get shared.
  const authParams = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };
  const mine = http.get(`${BASE_URL}/api/ratings`, authParams);
  check(mine, {
    'with token: 200': (r) => r.status === 200,
    'ratings is an array': (r) => Array.isArray(r.json('ratings')),
  });

  // ---
  // A wrong password must be refused. Negative checks protect you from an API that
  // quietly lets everyone in. This 401 is expected, yet it still counts in
  // http_req_failed. Expected statuses tell k6 it is wanted.
  const bad = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: 'nobody-here', password: 'wrong' }),
    { headers: JSON_HEADERS },
  );
  check(bad, { 'wrong password gives 401': (r) => r.status === 401 });
}
