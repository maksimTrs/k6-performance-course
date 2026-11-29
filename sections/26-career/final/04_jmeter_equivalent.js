// The k6 translation of 04_sample_plan.jmx, element by element.
// The JMeter plan: Thread Group (10 threads, ramp-up 10 s, run 25 s), CSV Data Set (users.csv),
// HTTP Request Defaults, POST login + JSON Extractor (token), GET quotes, POST pizza,
// Response Assertions, Constant Timer 1 s.
// Run: k6 run 04_jmeter_equivalent.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

// ---
// HTTP Request Defaults + User Defined Variables -> plain constants.
// JMeter's -Jhost=... becomes -e BASE_URL=... and is read from __ENV.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// CSV Data Set Config -> SharedArray. The file is read once in init code
// and shared read-only by every VU, like JMeter's "sharing mode: all threads".
// open() only works here, outside the functions.
const users = new SharedArray('users', () =>
  papaparse.parse(open('./data/users.csv'), { header: true, skipEmptyLines: true }).data);

// ---
// Thread Group -> one scenario. 10 threads with ramp-up 10 s is a ramp from
// 0 to 10 VUs; "duration 25 s" is the hold stage after it.
// Assertions that should fail the build -> thresholds (JMeter needs a plugin or a script for this).
export const options = {
  scenarios: {
    thread_group: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 10 },
        { duration: '15s', target: 10 },
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:pizza}': ['p(95)<500'],
  },
};

// ---
// setUp Thread Group -> setup(). Runs once before the load.
// The CSV users must exist, so register them; a user that already exists is fine.
// responseCallback tells k6 that 201 and 400 are both expected here, so a rerun
// does not count ten failed requests.
export function setup() {
  const expected = http.expectedStatuses(201, 400);
  for (const u of users) {
    http.post(`${BASE_URL}/api/users`, JSON.stringify(u),
      { headers: JSON_HEADERS, responseCallback: expected, tags: { name: 'register' } });
  }
}

export default function () {
  // ---
  // ${username} from the CSV -> pick a row. JMeter hands each thread the next
  // line; here VU 1 takes row 0, VU 2 row 1, so no two VUs share a user.
  const user = users[(__VU - 1) % users.length];

  // ---
  // Transaction Controller -> group(). HTTP Sampler -> http.post.
  // JSON Extractor ($.token) -> res.json('token'): an ordinary variable,
  // no post-processor and no ${token} string replacement.
  let token;
  group('login', () => {
    const res = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(user),
      { headers: JSON_HEADERS, tags: { name: 'login' } });
    // Response Assertion -> check(). A failed check does not stop the VU.
    check(res, { 'login 200': (r) => r.status === 200, 'token present': (r) => !!r.json('token') });
    token = res.json('token');
  });
  if (!token) return;

  // ---
  // HTTP Header Manager -> a headers object. Two samplers under one
  // controller -> two calls inside one group.
  group('order', () => {
    const auth = { ...JSON_HEADERS, Authorization: `Token ${token}` };
    const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
    check(quotes, { 'quotes 200': (r) => r.status === 200 });

    const pizza = http.post(`${BASE_URL}/api/pizza`,
      JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false }),
      { headers: auth, tags: { name: 'pizza' } });
    check(pizza, { 'pizza 200': (r) => r.status === 200, 'pizza has a name': (r) => !!r.json('pizza.name') });
  });

  // ---
  // Constant Timer 1000 ms -> sleep(1). In JMeter a timer runs before each
  // sampler in scope; in k6 the pause happens exactly where you write it.
  sleep(1);
}
