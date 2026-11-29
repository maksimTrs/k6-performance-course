// GraphQL over HTTP
// Target: the local http-lab server (servers/docker-compose.yml), POST http://localhost:18201/graphql
// Run:    k6 run 01_graphql.js

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const URL = __ENV.GRAPHQL_URL || 'http://localhost:18201/graphql';

// ---
// GraphQL has no "404" or "400" for a wrong query. It answers HTTP 200
// and puts the problem in an "errors" array in the body.
// So http_req_failed stays at 0 % while every answer is wrong.
// We count GraphQL errors ourselves, in our own Rate metric,
// and we put a threshold on it. This is the gate for a GraphQL test.
const graphqlErrors = new Rate('graphql_errors');

export const options = {
  vus: 5,
  duration: '15s',
  thresholds: {
    graphql_errors: ['rate<0.01'],
    'http_req_duration{name:PizzaList}': ['p(95)<300'],
  },
};

// ---
// Every GraphQL call is a POST to the SAME url. Without help, k6 shows one
// line for all of them and you cannot tell the slow query from the fast one.
// This helper sends the query and tags the request with the OPERATION name,
// so each operation gets its own timing.
// It also parses the body once and records if "errors" was present.
function gql(operationName, query, variables = {}) {
  const res = http.post(URL, JSON.stringify({ operationName, query, variables }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: operationName },
  });
  const body = res.status === 200 ? res.json() : { errors: [{ message: `HTTP ${res.status}` }] };
  graphqlErrors.add(Boolean(body.errors), { name: operationName });
  return body;
}

// ---
// The queries live at the top of the file as plain text.
// We use VARIABLES ($vegetarian, $id) and never glue values into the text.
// Glued values make every request a different string, which defeats
// server-side query caching and is how injection bugs start.
const PIZZA_LIST = `
  query PizzaList($vegetarian: Boolean, $first: Int) {
    pizzas(vegetarian: $vegetarian, first: $first) { id name calories }
  }`;

const PIZZA_DETAIL = `
  query PizzaDetail($id: ID!) {
    pizza(id: $id) { id name toppings ratings { stars } }
  }`;

const RATE_PIZZA = `
  mutation RatePizza($input: RatingInput!) {
    ratePizza(input: $input) { id stars }
  }`;

// ---
// The user journey: list pizzas, open one from the list, rate it.
// We ask only for the fields we need. That is the point of GraphQL,
// and it is also why response size depends on the QUERY, not on the URL.
// The id for the second call comes from the first answer (correlation).
export default function () {
  const list = gql('PizzaList', PIZZA_LIST, { vegetarian: true, first: 10 });
  const pizzas = list.data ? list.data.pizzas : [];
  check(pizzas, { 'list has pizzas': (p) => p.length > 0 });
  if (pizzas.length === 0) return;

  const id = pizzas[Math.floor(Math.random() * pizzas.length)].id;
  const detail = gql('PizzaDetail', PIZZA_DETAIL, { id });
  check(detail, { 'detail is the pizza we asked for': (d) => d.data && d.data.pizza.id === id });

  // ---
  // A mutation changes data. It is still a POST to the same URL.
  // We check the VALUE that came back, not only that something came back.
  const stars = 1 + Math.floor(Math.random() * 5);
  const rated = gql('RatePizza', RATE_PIZZA, { input: { pizzaId: id, stars } });
  check(rated, { 'rating saved with our stars': (r) => r.data && r.data.ratePizza.stars === stars });

  sleep(1);
}

// ---
// Proof of the trap, once, after the test: a rating of 9 stars is not valid.
// Look at the output: the HTTP status is 200 and the body has "errors".
// A test that only checks "status is 200" would call this a success.
export function teardown() {
  const res = http.post(
    URL,
    JSON.stringify({ query: RATE_PIZZA, variables: { input: { pizzaId: '1', stars: 9 } } }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'ProofOfTrap' } },
  );
  console.log(`invalid mutation -> HTTP ${res.status}, body: ${res.body}`);
}
