// Mistake 4  Hard-coded secrets and URLs (FIXED).
// The password comes from a k6 secret source, the URL from the environment.
//   k6 run --secret-source=mock=qp_password=12345678 m4_hardcoded_secrets_fixed.js
// In CI the value comes from the CI secret store:  --secret-source=file=/run/secrets/k6
import http from 'k6/http';
import { check } from 'k6';
import secrets from 'k6/secrets';

// ---
// Not secret, but different per environment: read it from -e, with a local default.


// ---
// The count threshold matters here. If the secret is missing the script throws
// before any request, and a rate threshold with no data passes. "At least one
// request was sent" turns that silent nothing into exit code 99.


// ---
// secrets.get() is async, so the function is async.
// If no secret source is configured it throws "no secret sources are configured"
// and the iteration ends: better than quietly logging in with an empty password.


  // ---
  // k6 knows this value is a secret and replaces it in every log line with
  // ***SECRET_REDACTED***. An __ENV variable does not get that protection.
