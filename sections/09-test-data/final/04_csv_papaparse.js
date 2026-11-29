// CSV files with papaparse
// Run: k6 run 04_csv_papaparse.js
// Data: data/users.csv with a header row: username,password,favourite_stars

// ---
// CSV is what testers actually get: an export from a spreadsheet or a database.
// Splitting lines on commas by hand breaks on the first quoted value that contains a
// comma (look at the last row of users.csv). papaparse is a real CSV parser, on jslib.
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

// --- keep
// Other imports and constants.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 5, duration: '10s' };

// ---
// Parse inside a SharedArray, so the file is read and parsed once for all VUs.
// header: true turns each row into an object keyed by the header names.
// skipEmptyLines drops the blank last line every CSV export seems to have.
// dynamicTyping turns "5" into the number 5.
const users = new SharedArray('csv users', function () {
  const parsed = papaparse.parse(open('./data/users.csv'), {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  });
  if (parsed.errors.length > 0) {
    throw new Error(`users.csv is broken: ${JSON.stringify(parsed.errors[0])}`);
  }
  return parsed.data;
});

// ---
// The users in the file must exist in the system before the test can log in with them.
// setup() registers them once. 201 = created now, 400 = already there from an earlier
// run. Both are fine, so we tell k6 both are expected.
export function setup() {
  console.log(
    `loaded ${users.length} users, last row password: "${users[users.length - 1].password}"`,
  );
  for (const u of users) {
    http.post(
      `${BASE_URL}/api/users`,
      JSON.stringify({ username: u.username, password: u.password }),
      {
        headers: JSON_HEADERS,
        responseCallback: http.expectedStatuses(201, 400),
      },
    );
  }
}

export default function () {
  // ---
  // Pick a row. The modulo wraps around when there are more VUs than rows:
  // VU 1 gets row 0, VU 2 row 1, and VU 11 would get row 0 again.
  // Whether sharing a user is acceptable is the topic of the next lesson.
  const user = users[(exec.vu.idInTest - 1) % users.length];

  // ---
  // Log in with the row's credentials. A failed login here means the data file and
  // the system disagree, and that is a test-data bug, not a performance problem.
  const login = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: user.username, password: user.password }),
    { headers: JSON_HEADERS },
  );
  if (!check(login, { 'CSV user can log in': (r) => r.status === 200 })) {
    console.error(`login failed for ${user.username}: ${login.status}`);
    return;
  }

  // ---
  // Use the other columns too. favourite_stars came out as a number thanks to dynamicTyping.
  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${login.json('token')}` } };
  const rate = http.post(
    `${BASE_URL}/api/ratings`,
    JSON.stringify({ stars: user.favourite_stars, pizza_id: 1 }),
    auth,
  );
  check(rate, {
    'rated with the stars from the CSV': (r) =>
      r.status === 201 && r.json('stars') === user.favourite_stars,
  });
  sleep(1);
}
