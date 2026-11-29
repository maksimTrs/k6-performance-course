// The "before" picture: a password in an environment variable leaks
// Run: k6 run --http-debug -e QP_PASSWORD=Local-Only-Pizza-Pw-42 07b_env_var_leak.js 2>&1 | grep -E "password is|X-Api-Key"
// Then the same with the v2.4 flag:  add --http-debug-redact  (masks credential HEADERS only)

// --- keep
// Imports and base URL.
import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export default function () {
  // ---
  // An environment variable is a plain string. k6 has no idea it is sensitive.
  // A debug line someone forgot prints it in clear text.
  const password = __ENV.QP_PASSWORD;
  console.log(`the password is: ${password}`);

  // ---
  // And --http-debug prints every header and body as sent. In a CI job that output
  // is stored and readable by everyone with access to the pipeline.
  // --http-debug-redact (new in v2.4) masks the well-known credential headers there:
  // Authorization, Cookie, X-API-Key and a few more. It does not know about your
  // console.log or about a password inside a JSON body. A secret source covers all
  // of those, which is why the secrets lesson uses one.
  http.get(`${BASE_URL}/api/headers`, { headers: { 'X-Api-Key': password } });
}
