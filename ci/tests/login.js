// Logs in to QuickPizza with a user name and password that come from the
// environment, never from the file. Used by the secrets/credentials lessons.
//
//   QP_USER=default QP_PASSWORD=12345678 k6 run ci/tests/login.js
//
// The script reads the two values with __ENV. It does NOT take them as
// `-e QP_PASSWORD=...` flags, because flags are printed in CI logs and in `ps`.

import http from 'k6/http';
import { check, fail } from 'k6';
import { buildReport } from './lib/report.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const USER = __ENV.QP_USER;
const PASSWORD = __ENV.QP_PASSWORD;

export const options = {
  vus: 1,
  iterations: Number(__ENV.ITERATIONS || 5),
  thresholds: { checks: ['rate==1'], http_req_failed: ['rate<0.01'] },
};

export function setup() {
  // A missing secret must fail fast with a clear message, and without printing the other one.
  if (!USER || !PASSWORD) {
    fail('QP_USER and QP_PASSWORD must be set in the environment (CI secret or credential).');
  }
}

export default function () {
  const res = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: USER, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'login' } }
  );
  const ok = check(res, {
    'login is 200': (r) => r.status === 200,
    'login returns a token': (r) => r.status === 200 && String(r.json('token')).length === 16,
  });
  if (!ok) return;

  const token = res.json('token');
  const ratings = http.get(`${BASE_URL}/api/ratings`, {
    headers: { Authorization: `Token ${token}` },
    tags: { name: 'ratings' },
  });
  check(ratings, { 'ratings is 200 with the token': (r) => r.status === 200 });
}

export function handleSummary(data) {
  return buildReport(data, { name: 'login' });
}
