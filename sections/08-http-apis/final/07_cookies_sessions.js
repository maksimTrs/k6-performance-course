// Cookies and sessions
// Run: k6 run 07_cookies_sessions.js
// QuickPizza endpoints used:
//   POST /api/cookies?name=value        sets cookies
//   GET  /api/cookies                   echoes the cookies it received
//   POST /api/csrf-token                sets a csrf_token cookie
//   POST /api/users/token/login?set_cookie=true   also sets the qp_user_token session cookie

// --- keep
// Imports, base URL, and two iterations so we can see what a new iteration does to cookies.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 1, iterations: 2 };

export default function () {
  // ---
  // Every VU has its own cookie jar, like every browser has its own cookies.
  // k6 EMPTIES the jar at the start of each iteration: a new iteration is a new visitor.
  // So this line prints an empty jar on both iterations.
  const jar = http.cookieJar();
  console.log(
    `iteration ${__ITER} starts with jar: ${JSON.stringify(jar.cookiesForURL(BASE_URL))}`,
  );

  // ---
  // The server sets a cookie with a Set-Cookie response header. k6 stores it in the
  // jar and sends it back on later requests to the same site. You write no code for that.
  const set = http.post(`${BASE_URL}/api/cookies?theme=dark&lang=en`);
  console.log(`Set-Cookie seen in the response: ${JSON.stringify(Object.keys(set.cookies))}`);
  const echo = http.get(`${BASE_URL}/api/cookies`);
  check(echo, {
    'server received both cookies': (r) =>
      r.json('cookies.theme') === 'dark' && r.json('cookies.lang') === 'en',
  });

  // ---
  // CSRF protection: the server hands out a secret in a cookie and expects the same
  // value back in the request body. Read it from the response cookies. That is correlation
  // again, the value just lives in a cookie instead of the JSON.
  const csrfRes = http.post(`${BASE_URL}/api/csrf-token`);
  const csrf = csrfRes.cookies.csrf_token[0].value;

  // --- keep
  // Register a user for the login below.
  const creds = { username: `cookie_${__VU}_${__ITER}_${Date.now()}`, password: 'Pizza-123!' };
  http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });

  // ---
  // Forget the csrf field and the login is refused, even with the right password.
  // This is a common reason a recorded login "works in the browser but not in k6".
  const noCsrf = http.post(
    `${BASE_URL}/api/users/token/login?set_cookie=true`,
    JSON.stringify(creds),
    { headers: JSON_HEADERS },
  );
  console.log(`login without csrf field: ${noCsrf.status} ${noCsrf.body.trim()}`);

  // ---
  // Send the csrf value and ask for a session cookie. The server sets qp_user_token.
  const login = http.post(
    `${BASE_URL}/api/users/token/login?set_cookie=true`,
    JSON.stringify({ ...creds, csrf: csrf }),
    { headers: JSON_HEADERS },
  );
  check(login, {
    'login sets the session cookie': (r) =>
      r.status === 200 && r.cookies.qp_user_token !== undefined,
  });

  // ---
  // Session auth: no Authorization header at all. The jar sends the session cookie
  // and the server knows who we are. This is how most web sites keep you signed in.
  const mine = http.get(`${BASE_URL}/api/ratings`);
  check(mine, { 'cookie alone authenticates (200)': (r) => r.status === 200 });

  // ---
  // You can also write cookies yourself. jar.set adds one for every later request;
  // the cookies param adds one to a single request only.
  jar.set(BASE_URL, 'promo', 'WELCOME10');
  const withExtra = http.get(`${BASE_URL}/api/cookies`, { cookies: { once: 'only-this-request' } });
  console.log(`server now sees: ${Object.keys(withExtra.json('cookies')).sort().join(', ')}`);

  // ---
  // Log out and the server expires the session cookie. The next request is anonymous again.
  // Check this in real tests: a logout that leaves the session alive is a security bug.
  http.post(`${BASE_URL}/api/users/token/logout`);
  const after = http.get(`${BASE_URL}/api/ratings`);
  check(after, { 'after logout: 401': (r) => r.status === 401 });
}
