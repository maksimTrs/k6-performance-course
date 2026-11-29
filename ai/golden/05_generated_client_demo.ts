// Lesson 23.5 (side note)  The client that `k6 x openapi` generates, with a workload on top.
// Regenerate the client (deterministic, no AI):
//   k6 x openapi apps/quickpizza/quickpizza-openapi.yaml --out ai/golden/generated/quickpizza-client.ts
// Run:
//   k6 run ai/golden/05_generated_client_demo.ts
import { check, sleep } from 'k6';
import { QuickPizzaAPIClient } from './generated/quickpizza-client.ts';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// The generator gives you methods. Load shape and pass/fail rules are still yours to write.
export const options = {
  vus: 2,
  duration: '10s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:POST /api/pizza}': ['p(95)<500'],
  },
};

// Every generated method is async (it uses http.asyncRequest), so the test function is async too.
export default async function (): Promise<void> {
  const anonymous = new QuickPizzaAPIClient({ baseUrl: BASE_URL });
  const user = { username: `gen_${__VU}_${__ITER}_${Date.now()}`, password: 'generated-pass-1' };

  // Two things the generated client does NOT do for you (v0.1.0):
  // 1. it sets no `name` tag, so we pass one in k6Params on every call;
  // 2. it does not apply the spec's security scheme, so we add the header ourselves.
  const registered = await anonymous.registerUser({ body: user, k6Params: { tags: { name: 'POST /api/users' } } });
  const login = await anonymous.loginUser({ body: user, k6Params: { tags: { name: 'POST /api/users/token/login' } } });
  // `status` narrows the type: inside this `if`, login.data is the 200 body from the spec.
  if (!check(login, { 'login 200': (r) => r.status === 200 }) || login.status !== 200) return;
  check(registered, { 'register 201': (r) => r.status === 201 });

  const client = new QuickPizzaAPIClient({
    baseUrl: BASE_URL,
    commonK6Params: { headers: { Authorization: `Token ${login.data.token}` } },
  });
  sleep(1);

  const pizza = await client.getPizzaRecommendation({
    body: { mustBeVegetarian: true },
    k6Params: { tags: { name: 'POST /api/pizza' } },
  });
  if (!check(pizza, { 'pizza 200': (r) => r.status === 200 }) || pizza.status !== 200) return;
  sleep(1);

  const rating = await client.createRating({
    body: { pizza_id: pizza.data.pizza?.id ?? 0, stars: 5 },
    k6Params: { tags: { name: 'POST /api/ratings' } },
  });
  check(rating, { 'rating 201': (r) => r.status === 201 });
  sleep(1);
}
