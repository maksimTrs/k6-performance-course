// Several scenarios in one test: browse, buy, admin, at real ratios
// Target: QuickPizza on http://localhost:3333
// The mix comes from "production": 80% browse, 15% buy, 5% admin.
//
//   k6 run 06_scenario_mix.js
//   k6 run -e TOTAL_PER_SECOND=20 06_scenario_mix.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// Start from ONE number, the total arrival rate, and the mix in percent.
// Then every scenario rate is calculated, never typed by hand.
// When the business says "plan for double", you change one number.


// ---
// 5% of 10 per second is 0.5 per second, and `rate` must be a whole number.
// The fix: express every rate per MINUTE. 0.5 per second = 30 per minute.
// The common mistake is to round 0.5 up to 1 and double the admin traffic.


// ---
// A small factory, so the three scenarios cannot drift apart.
// Each one is an open-model scenario with its own function (`exec`).
// VUs: rate per second x about 0.1 s per iteration, with generous headroom.


// ---
// Three scenarios run at the same time. The `scenario` tag is added by k6,
// so we can set a different limit for each kind of user.
// Browsing must be fast. Buying may take longer. Admin is rare and can be slower.


// ---
// Browse: a visitor opens the page data and looks at one recommendation.


// ---
// Buy: get a recommendation, then rate it. Two requests that depend on each
// other, so the pizza id from the first one goes into the second.


// ---
// Admin: log in as admin, then review the ratings. Rare, but it must be in
// the test: rare heavy requests are often the ones that hurt everyone else.
