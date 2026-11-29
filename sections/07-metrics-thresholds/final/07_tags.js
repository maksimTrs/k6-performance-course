// System tags and custom tags
// A tag is a label on a measurement: name=value. Tags are how you slice
// results later, in thresholds and in dashboards.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run --tag testid=demo-001 --out json=out.json 07_tags.js
//   python3 ../support/series_count.py out.json --tags http_req_duration
//   python3 ../support/series_count.py out.json --tags checks
//   python3 ../support/series_count.py out.json --tags pizza_calories

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, group } from 'k6';
import exec from 'k6/execution';
import { Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const calories = new Trend('pizza_calories');

// ---
// SYSTEM tags are added by k6 on its own: method, status, url, name, group,
// scenario, check, error, expected_response and a few more.
// You can see the default list in `k6 run --help` under --system-tags.
//
// Level 1 of custom tags: options.tags. They go on EVERY sample of the test.
// Use them for facts about the run: environment, team, build number.
// The --tag flag on the command line does the same thing, per run.
// Careful: a --tag flag REPLACES options.tags, it does not add to them
// (unless you switch on the merge-run-tags feature).
export const options = {
  vus: 1,
  iterations: 2,
  tags: { env: 'local', team: 'checkout' },
  // ---
  // Tags are what thresholds filter on. These three use tags we set below.
  // Empty lists judge nothing. They only print each slice in the summary.
  thresholds: {
    'http_req_duration{type:api}': ['p(95)<500'],
    'http_req_duration{customer:returning}': [],
    'pizza_calories{dough:Thin}': [],
  },
};

export default function () {
  // ---
  // Level 2: tags on ONE request, in the params object.
  // `type: 'api'` lets us write one threshold for all API calls later.
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({}), {
    headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
    tags: { type: 'api', feature: 'recommendation' },
  });

  // ---
  // Level 3: tags on a check, and on a custom metric sample.
  check(res, { 'status is 200': (r) => r.status === 200 }, { feature: 'recommendation' });
  calories.add(res.json('calories'), { dough: res.json('pizza.dough.name') });

  // ---
  // Level 4: tags for everything a VU does from now on.
  // exec.vu.metrics.tags is a live object. Set a key, and every sample this
  // VU creates after this line carries it. Delete the key to stop.
  // Useful for "which step of the journey" or "which kind of customer".
  exec.vu.metrics.tags['customer'] = 'returning';
  group('ratings', () => {
    http.get(`${BASE}/api/ratings`, { headers: { Authorization: 'token abcdef0123456789' } });
  });
  delete exec.vu.metrics.tags['customer'];

  // ---
  // A warning before you tag everything. Every distinct tag VALUE creates a
  // new time series. A tag with a few values (env, type, feature) is cheap.
  // A tag with a value per user or per order id is not. Never put ids in tags.
  // The URL grouping lesson shows what that costs.
  http.get(`${BASE}/api/quotes`);
}
