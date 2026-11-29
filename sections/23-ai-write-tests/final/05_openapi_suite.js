// From an OpenAPI file to a test suite: the golden answer.
// Input: apps/quickpizza/quickpizza-openapi.yaml. Prompt: ai/prompts/05_openapi_to_suite.md.
// One file, two scenarios: a contract pass over every operation we care about,
// then a small load on the journey the spec implies.
//   k6 run sections/23-ai-write-tests/final/05_openapi_suite.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';

// --- keep
// Target and the documented demo login. Both can be replaced from the command line.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// Two scenarios, one after the other. `exec` picks the function each one runs.
// The contract pass is 1 VU, 1 iteration: it answers "does the API match the spec".
// The journey starts after it (startTime) and answers "is it fast enough".
export const options = {
  scenarios: {
    contract: { executor: 'shared-iterations', vus: 1, iterations: 1, exec: 'contract' },
    journey: {
      executor: 'ramping-vus',
      startTime: '5s',
      stages: [
        { duration: '5s', target: 5 },
        { duration: '10s', target: 5 },
        { duration: '3s', target: 0 },
      ],
      exec: 'journey',
    },
  },
  // ---
  // A threshold per scenario, using the scenario tag k6 adds by itself.
  // The contract pass must be perfect. The journey has a latency budget.
  thresholds: {
    'checks{scenario:contract}': ['rate==1'],
    'checks{scenario:journey}': ['rate>0.99'],
    'http_req_duration{scenario:journey}': ['p(95)<500'],
    'http_req_failed{scenario:journey}': ['rate<0.01'],
  },
};

// ---
// One helper for every call. The `name` tag is the PATH TEMPLATE from the spec
// ("/api/ratings/{id}"), never the real URL. Without it every id becomes its own
// metric series. `responseCallback` tells k6 which statuses are expected, so a
// documented 404 does not count as a failed request.
function call(method, template, { path = {}, body, token, expect = 200 } = {}) {
  const url = BASE_URL + template.replace(/\{(\w+)\}/g, (_, key) => path[key]);
  const headers = { ...JSON_HEADERS };
  if (token) headers.Authorization = `Token ${token}`;
  const res = http.request(method, url, body ? JSON.stringify(body) : null, {
    headers,
    tags: { name: `${method} ${template}` },
    responseCallback: http.expectedStatuses(expect),
  });
  check(res, { [`${method} ${template} -> ${expect}`]: (r) => r.status === expect });
  return res;
}

// ---
// The spec says which operations need the authToken security scheme.
// registerUser + loginUser give us a token, exactly as the spec describes.
function newSession() {
  const user = { username: `oas_${__VU}_${__ITER}_${Date.now()}`, password: 'spec-pass-1' };
  call('POST', '/api/users', { body: user, expect: 201 });
  const login = call('POST', '/api/users/token/login', { body: user });
  return login.status === 200 ? login.json('token') : null;
}

// ---
// The contract pass: every operation once, with the status the spec documents,
// including the negative cases an AI tends to skip (401 without a token, 404 for a missing id).
export function contract() {
  group('public', () => {
    for (const path of ['/api/quotes', '/api/names', '/api/adjectives', '/api/config', '/ready', '/healthz']) {
      call('GET', path);
    }
  });
  group('security', () => {
    call('POST', '/api/pizza', { body: {}, expect: 401 });
    call('GET', '/api/ratings', { expect: 401 });
  });
  const token = newSession();
  if (!token) return;
  group('catalog', () => {
    call('GET', '/api/doughs', { token });
    call('GET', '/api/tools', { token });
    const ingredients = call('GET', '/api/ingredients/{type}', { path: { type: 'topping' }, token });
    check(ingredients, { 'ingredients is a list': (r) => Array.isArray(r.json('ingredients')) });
  });
  group('pizza and ratings', () => {
    const pizza = call('POST', '/api/pizza', { body: { mustBeVegetarian: true }, token });
    check(pizza, { 'vegetarian was respected': (r) => r.json('vegetarian') === true });
    const rating = call('POST', '/api/ratings', { body: { pizza_id: pizza.json('pizza.id'), stars: 3 }, token, expect: 201 });
    const id = rating.json('id');
    call('GET', '/api/ratings/{id}', { path: { id }, token });
    call('PUT', '/api/ratings/{id}', { path: { id }, body: { pizza_id: pizza.json('pizza.id'), stars: 4 }, token });
    call('DELETE', '/api/ratings/{id}', { path: { id }, token, expect: 204 });
    call('GET', '/api/ratings/{id}', { path: { id }, token, expect: 404 });
  });
}

// ---
// The journey: the order a real client calls these operations in, with think time.
// A spec lists operations; it does not say which ones are popular. That mix is a
// decision for a human with production data, so the prompt asks the AI to say what it assumed.
export function journey() {
  const token = newSession();
  if (!token) return;
  sleep(1);
  const pizza = call('POST', '/api/pizza', { body: {}, token });
  sleep(1 + Math.random());
  if (pizza.status === 200) {
    call('POST', '/api/ratings', { body: { pizza_id: pizza.json('pizza.id'), stars: 5 }, token, expect: 201 });
  }
  sleep(1);
}
