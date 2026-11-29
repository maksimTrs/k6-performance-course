// Postman collection to k6: the golden answer.
// Input: ai/samples/quickpizza.postman_collection.json (2 folders, 4 requests).
// Prompt: ai/prompts/06_postman_to_k6.md.
//   k6 run sections/23-ai-write-tests/final/06_postman_to_k6.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';

// ---
// Collection variables become one object. {{baseUrl}} and {{password}} had values
// in the collection; they move to the environment so no value lives in the script.
// {{username}}, {{token}} and {{pizzaId}} were set by scripts: they become plain variables.
const vars = {
  baseUrl: __ENV.BASE_URL || 'http://localhost:3333',
  password: __ENV.QP_NEW_USER_PASSWORD || 'postman-pass-1',
};
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// Postman runs the collection once. k6 needs a load shape and pass/fail rules.
// The collection had a test "answers in under 500 ms" on ONE response.
// For load that becomes a threshold on a percentile, not a check on each response.
export const options = {
  vus: Number(__ENV.VUS || 3),
  duration: __ENV.DURATION || '15s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:Get a pizza recommendation}': ['p(95)<500'],
  },
};

// ---
// One helper keeps the request names from the collection as the `name` tag,
// so the k6 results use the words the team already knows from Postman.
function send(name, method, path, body, token) {
  const headers = { ...JSON_HEADERS };
  if (token) headers.Authorization = `Token ${token}`;
  return http.request(method, vars.baseUrl + path, JSON.stringify(body), { headers, tags: { name } });
}

export default function () {
  // ---
  // The pre-request script was: username = 'pm_user_' + Date.now().
  // With many VUs two of them can share a millisecond, so add the VU and iteration.
  const username = `pm_user_${__VU}_${__ITER}_${Date.now()}`;
  let token;

  // ---
  // A folder becomes a group. Each pm.test becomes a check with the same words.
  // pm.collectionVariables.set('token', ...) becomes a normal assignment.
  group('Users', () => {
    const register = send('Register user', 'POST', '/api/users', { username, password: vars.password });
    check(register, { 'status is 201': (r) => r.status === 201 });
    const login = send('Login', 'POST', '/api/users/token/login', { username, password: vars.password });
    check(login, { 'status is 200': (r) => r.status === 200 });
    token = login.json('token');
  });
  if (!token) return; // the collection would go on and fail four more times; stop instead
  sleep(1 + Math.random());

  group('Pizza', () => {
    const pizza = send('Get a pizza recommendation', 'POST', '/api/pizza', {
      maxCaloriesPerSlice: 1000, mustBeVegetarian: false, excludedIngredients: [], excludedTools: [],
      maxNumberOfToppings: 5, minNumberOfToppings: 2,
    }, token);
    check(pizza, { 'status is 200': (r) => r.status === 200 });
    if (pizza.status !== 200) return;
    const pizzaId = pizza.json('pizza.id');
    sleep(1 + Math.random());
    const rating = send('Rate the pizza', 'POST', '/api/ratings', { pizza_id: pizzaId, stars: 4 }, token);
    check(rating, { 'status is 201': (r) => r.status === 201 });
  });
  sleep(1);
}
