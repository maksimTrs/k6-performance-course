// Mistake 4  Hard-coded secrets and URLs (FIXED).
// The password comes from a k6 secret source, the URL from the environment.
//   k6 run --secret-source=mock=qp_password=12345678 m4_hardcoded_secrets_fixed.js
// In CI the value comes from the CI secret store:  --secret-source=file=/run/secrets/k6
import http from 'k6/http';
import { check } from 'k6';
import secrets from 'k6/secrets';

// ---
// Not secret, but different per environment: read it from -e, with a local default.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const USERNAME = __ENV.QP_USERNAME || 'default';

// ---
// The count threshold matters here. If the secret is missing the script throws
// before any request, and a rate threshold with no data passes. "At least one
// request was sent" turns that silent nothing into exit code 99.
export const options = {
  vus: 1,
  iterations: 1,
  thresholds: { checks: ['rate==1'], http_reqs: ['count>=1'] },
};

// ---
// secrets.get() is async, so the function is async.
// If no secret source is configured it throws "no secret sources are configured"
// and the iteration ends: better than quietly logging in with an empty password.
export default async function () {
  const password = await secrets.get('qp_password');

  // ---
  // k6 knows this value is a secret and replaces it in every log line with
  // ***SECRET_REDACTED***. An __ENV variable does not get that protection.
  console.log(`logging in as ${USERNAME} with ${password}`);

  const res = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: USERNAME, password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /api/users/token/login' } },
  );
  check(res, { 'login 200': (r) => r.status === 200 });
}
