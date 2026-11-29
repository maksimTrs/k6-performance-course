// Assignment 9.1 solution: 1,000 unique users from a CSV, each row used exactly once
// Run: k6 run make_users_csv.js && k6 run solution.js
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const EXPECTED_ROWS = 1000;

// Parsed once, shared by all VUs.
const users = new SharedArray('users-1000', function () {
  return papaparse.parse(open('./users-1000.csv'), { header: true, skipEmptyLines: true }).data;
});

// Fail before the test starts if the data is not what the test assumes.
if (users.length !== EXPECTED_ROWS) {
  throw new Error(
    `users-1000.csv has ${users.length} rows, expected ${EXPECTED_ROWS}. Run: k6 run make_users_csv.js`,
  );
}

const registered = new Counter('users_registered');

export const options = {
  scenarios: {
    register: {
      executor: 'shared-iterations',
      vus: 20,
      iterations: EXPECTED_ROWS,
      maxDuration: '2m',
    },
  },
  thresholds: {
    users_registered: [`count==${EXPECTED_ROWS}`],
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

export default function () {
  // iterationInTest is unique across all VUs of the scenario: 0..999, each exactly once.
  const user = users[exec.scenario.iterationInTest];
  const body = JSON.stringify({ username: user.username, password: user.password });

  const reg = http.post(`${BASE_URL}/api/users`, body, { headers: JSON_HEADERS });
  if (check(reg, { 'registered (201)': (r) => r.status === 201 })) {
    registered.add(1);
  } else {
    console.error(
      `row ${exec.scenario.iterationInTest} ${user.username}: ${reg.status} ${reg.body}`,
    );
  }

  const login = http.post(`${BASE_URL}/api/users/token/login`, body, { headers: JSON_HEADERS });
  check(login, { 'logged in (200)': (r) => r.status === 200 });
}
