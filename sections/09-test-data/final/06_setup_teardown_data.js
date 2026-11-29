// Creating test data in setup, cleaning in teardown
// Run: k6 run 06_setup_teardown_data.js
// Flags worth knowing: --no-setup and --no-teardown skip those stages.

// --- keep
// Imports and constants.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const USER_COUNT = 5;

export const options = {
  vus: 5,
  duration: '10s',
  // ---
  // setup has its own time limit, 60 seconds by default. Creating data can be slow,
  // so raise it on purpose instead of meeting the limit halfway through a big seed.
  setupTimeout: '2m',
  teardownTimeout: '1m',
  thresholds: { 'http_req_duration{stage:test}': ['p(95)<500'] },
};

// ---
// setup() runs ONCE, before any VU starts, and its requests are tagged group ::setup.
// Create what the test needs here: one user per VU, already logged in.
// Whatever it returns is handed to every VU and to teardown.
export function setup() {
  const runId = Date.now();
  const users = [];
  for (let i = 0; i < USER_COUNT; i++) {
    const creds = { username: `setup_${runId}_${i}`, password: 'Pizza-123!' };
    http.post(`${BASE_URL}/api/users`, JSON.stringify(creds), { headers: JSON_HEADERS });
    const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(creds), {
      headers: JSON_HEADERS,
    });
    users.push({ username: creds.username, token: login.json('token') });
  }

  // ---
  // If setup cannot prepare the data, the test must not start. Throwing here aborts
  // the run before any load, which is far better than 10 minutes of 401 errors.
  // Note: when setup throws, teardown does NOT run.
  if (users.some((u) => !u.token)) {
    throw new Error('setup could not log in every user');
  }
  console.log(`setup created ${users.length} users for run ${runId}`);
  return { runId: runId, users: users };
}

export default function (data) {
  // ---
  // The data arrives as the first argument. It was turned into JSON and back, so it
  // holds plain values only: no functions, no class instances. Every VU gets its own
  // COPY: changing it here changes nothing for other VUs or for teardown.
  const me = data.users[(exec.vu.idInTest - 1) % data.users.length];
  const auth = {
    headers: { ...JSON_HEADERS, Authorization: `Token ${me.token}` },
    tags: { stage: 'test' },
  };

  // ---
  // The measured part. Only these requests carry the tag stage:test, so the threshold
  // above judges the test itself and not the setup and teardown calls.
  const rate = http.post(
    `${BASE_URL}/api/ratings`,
    JSON.stringify({ stars: 5, pizza_id: 1 }),
    auth,
  );
  check(rate, { 'rating created (201)': (r) => r.status === 201 });
  sleep(1);
}

// ---
// teardown() runs ONCE after the last VU finishes, also when thresholds failed.
// It gets the same data setup returned. Clean up what the test created, so the next
// run starts from the same state and the database does not grow forever.
export function teardown(data) {
  let removed = 0;
  for (const user of data.users) {
    const auth = { headers: { Authorization: `Token ${user.token}` } };
    const before = http.get(`${BASE_URL}/api/ratings`, auth).json('ratings.#');
    const del = http.del(`${BASE_URL}/api/ratings`, null, auth);
    if (del.status === 204) removed += before;
  }

  // ---
  // Say what was cleaned. A silent teardown hides the day it stops working.
  // Limits to remember: teardown does not run if k6 is killed hard or setup threw,
  // so never rely on it as the only cleanup of a shared environment.
  console.log(`teardown removed ${removed} ratings created by run ${data.runId}`);
}
