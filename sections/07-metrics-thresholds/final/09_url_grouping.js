// The URL grouping problem (high cardinality) and how to fix it
// /api/pizza/1, /api/pizza/2, /api/pizza/3 ... is ONE endpoint for a human.
// For k6 each address is a different `url` tag, so each becomes its own time series.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run -e FIX=none     --out json=none.json 09_url_grouping.js ; python3 ../support/series_count.py none.json
//   k6 run -e FIX=name     --out json=name.json 09_url_grouping.js ; python3 ../support/series_count.py name.json
//   k6 run -e FIX=template --out json=tmpl.json 09_url_grouping.js ; python3 ../support/series_count.py tmpl.json

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const FIX = __ENV.FIX || 'none';
const AUTH = { Authorization: 'token abcdef0123456789' };

// ---
// setup() creates 40 pizzas and returns their ids, so the test has
// 40 different URLs to read. The data returned here is passed to every VU.
export function setup() {
  const ids = [];
  for (let i = 0; i < 40; i++) {
    const res = http.post(`${BASE}/api/pizza`, JSON.stringify({}), {
      headers: { 'Content-Type': 'application/json', ...AUTH },
      tags: { name: 'setup: create pizza' },
    });
    ids.push(res.json('pizza.id'));
  }
  return { ids };
}

// ---
// We want ONE rule for the endpoint "get a pizza by id".
// The filter uses the `name` tag. By default name is a copy of the url,
// so without a fix NO sample matches this rule.
// Look closely at the first run: the p(95) rule on the empty slice PASSES
// with p(95)=0s. A threshold that matches nothing is green. That is the trap.
// The `count>=100` rule is the guard: an empty slice now fails loudly.
const NAME = FIX === 'template' ? '${}/api/pizza/${}' : 'GET /api/pizza/:id';

export const options = {
  vus: 4,
  duration: '10s',
  thresholds: {
    [`http_req_duration{name:${NAME}}`]: ['p(95)<300'],
    [`http_reqs{name:${NAME}}`]: ['count>=100'],
  },
};

// ---
// The problem: the id is part of the URL, so every id is a new series.
// 40 ids here. Think of 2 million order ids in a real test.
// Every series costs memory in k6 and storage in Prometheus or Grafana Cloud,
// and the dashboard gets one line per id, which nobody can read.
function getRaw(id) {
  return http.get(`${BASE}/api/pizza/${id}`, { headers: AUTH });
}

// ---
// Fix 1: set the `name` tag yourself. All ids now share one name.
// The url tag follows the name, so the series collapse into one.
function getWithName(id) {
  return http.get(`${BASE}/api/pizza/${id}`, {
    headers: AUTH,
    tags: { name: 'GET /api/pizza/:id' },
  });
}

// ---
// Fix 2: the http.url template tag. k6 builds the real URL for the request
// but uses the template text as the name, with ${} in place of EVERY variable.
// Our host is a variable too, so the name becomes "${}/api/pizza/${}".
// Less typing, but a less readable name, and rules must use exactly that text.
function getWithTemplate(id) {
  return http.get(http.url`${BASE}/api/pizza/${id}`, { headers: AUTH });
}

// ---
// Pick a random pizza and read it with the chosen method.
export default function (data) {
  const id = data.ids[Math.floor(Math.random() * data.ids.length)];
  const get = { none: getRaw, name: getWithName, template: getWithTemplate }[FIX];
  const res = get(id);
  check(res, { 'pizza found': (r) => r.status === 200 });
  sleep(0.1);
}
