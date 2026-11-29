// What to run where: smoke on every PR, load nightly, soak weekly
//
// The policy of this course, as code. One script, one variable from the pipeline:
//
//   k6 run -e TRIGGER=pull_request 02_what_runs_where.js     -> smoke   (about 20 s)
//   k6 run -e TRIGGER=nightly      02_what_runs_where.js     -> load    (13 min)
//   k6 run -e TRIGGER=weekly       02_what_runs_where.js     -> soak    (4 h)
//   k6 run -e TRIGGER=release      02_what_runs_where.js     -> stress  (7 min)
//
// To see a long shape in seconds while learning:  -e TIME_SCALE=0.02
// Target: QuickPizza on http://localhost:3333 (local only).

// --- keep
// Imports, the target and the time scale used only for demos.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';
const TIME_SCALE = Number(__ENV.TIME_SCALE || 1);
const t = (seconds) => `${Math.max(1, Math.round(seconds * TIME_SCALE))}s`;

// ---
// Rule 1: the pipeline says WHY it runs, not HOW to test.
// The trigger is a word like "pull_request" or "nightly".
// The mapping from trigger to test type lives here, in one reviewed place.
// The common mistake is to put VUs and durations into the pipeline YAML,
// where five workflows slowly drift apart.


// ---
// Rule 2: a pull request gets the smoke test, and only the smoke test.
// A PR check must finish in about a minute, or people stop waiting for it.
// Two VUs cannot measure capacity. They answer one question:
// "did this commit break the app or make it clearly slower?"


// ---
// Rule 3: the load test runs at night, at the traffic you expect on a normal busy day.
// It is too slow for a PR and it needs a quiet environment.
// Its thresholds are your service level objectives, so they are tighter than the smoke test.


// ---
// Rule 4: the soak test runs once a week, for hours, at moderate load.
// It finds what short tests cannot: memory leaks, full disks, connection leaks.
// The stress test runs before a release, by hand. It looks for the limit,
// so its only gate is "the app did not collapse".


// ---
// Pick the profile and tag every metric with the test type and the trigger.
// The tags are what lets you filter "only nightly load runs" on a dashboard later.


// --- keep
// The user journey is the same for every test type. Only the load shape changes.
export default function () {
  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'quotes' } });
  check(quotes, { 'quotes is 200': (r) => r.status === 200 });

  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxNumberOfToppings: 4 }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
    tags: { name: 'pizza' },
  });
  check(pizza, { 'pizza is 200': (r) => r.status === 200 });

  sleep(1);
}

// --- keep
// Print the decision, so the pipeline log shows which test ran and why.
export function setup() {
  console.log(`trigger=${TRIGGER} -> test type=${TEST_TYPE}, stages=${JSON.stringify(options.stages)}`);
}
