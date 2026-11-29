// Secrets: secret sources, never in the repo
// Setup once:  cp secrets/local.secrets.example secrets/local.secrets      (git-ignored)
// Run 1 (file source):  k6 run --secret-source=file=secrets/local.secrets 07_secrets.js
// Run 2 (mock source, for a quick try):
//   k6 run --secret-source=mock=qp_password=Typed-On-The-Cli-1,api_key=abc 07_secrets.js
// Run 3 (no source): k6 run 07_secrets.js          aborts: "no secret sources are configured", exit code 108
// Run 4 (see the redaction on the wire):
//   k6 run --http-debug=full --secret-source=file=secrets/local.secrets 07_secrets.js 2>&1 | grep -i -E "x-api-key|password"

// ---
// k6/secrets is a built-in module. The values do not come from the script and not
// from __ENV. They come from a "secret source" you name on the command line.
import secrets from 'k6/secrets';

// --- keep
// Other imports and constants.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 1, iterations: 1 };

// ---
// Why not just __ENV.PASSWORD? Because an environment variable is an ordinary string.
// One console.log, one error message with the request body, one --http-debug run and
// the password is in the CI log for everyone to read. A value from a secret source is
// tracked by k6 and replaced with ***SECRET_REDACTED*** wherever k6 writes logs.
// Reading a secret is asynchronous, so the function is async and we await the value.
// A missing secret must stop the run. Left alone, the error only ends the iteration
// and k6 still exits with code 0: a green pipeline that tested nothing.
async function requireSecret(name) {
  try {
    return await secrets.get(name);
  } catch (e) {
    exec.test.abort(`secret "${name}" is not available: ${e}`);
  }
}

export default async function () {
  const password = await requireSecret('qp_password');
  const apiKey = await requireSecret('api_key');

  // ---
  // Prove the redaction. We log the secret on purpose, plain and inside other text.
  // The script still has the real value: its length is right and the login works.
  console.log(`the password is: ${password}`);
  console.log(
    `inside JSON: ${JSON.stringify({ password: password })}, real length: ${password.length}`,
  );

  // ---
  // Use the secret like any other string: in a body, in a header.
  const creds = { username: `secret_${Date.now()}`, password: password };
  const reg = http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });
  const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
    headers: JSON_HEADERS,
  });
  check(reg, { 'registered with the secret password': (r) => r.status === 201 });
  check(login, { 'logged in with the secret password': (r) => r.status === 200 });

  // ---
  // A secret in a header. This endpoint echoes the headers back, so the server
  // clearly received the real key, and the log line shows it redacted.
  const echo = http.get(`${BASE_URL}/api/headers`, { headers: { 'X-Api-Key': apiKey } });
  check(echo, { 'server received the real key': (r) => r.json('headers.X-Api-Key') === apiKey });
  console.log(`server echoed: ${echo.body.trim()}`);

  // ---
  // What redaction does NOT cover. It protects k6's own log output. It does not protect
  // a results file you write yourself, a value you send to the wrong URL, or a secrets
  // file you commit. So: the real file is git-ignored, the repo holds only the .example,
  // and in a pipeline the file is written from the CI system's secret store at run time.
  // The secrets file allows no comment lines. See secrets/README.md for the format.
  // Several sources can be named: --secret-source=file=name=ci,filename=ci.secrets
  // and the script reads from one with secrets.source('ci').get('qp_password').
  check(password, { 'secret is not empty': (p) => p.length > 0 });
}
