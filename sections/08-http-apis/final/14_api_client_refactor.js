// Refactoring: a request helper and an API client
// Run: k6 run 14_api_client_refactor.js
// Files: lib/http-helper.js (one function sends every request)
//        lib/quickpizza-client.js (one method per business action)
// This is the full flow from earlier in this section. Compare the two files side by side.

// --- keep
// Imports. Note what is missing: no k6/http and no check. The client owns those.
import { sleep } from 'k6';
import { QuickPizzaClient } from './lib/quickpizza-client.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// --- keep
// Same load and the same gates as the full flow.
export const options = {
  vus: 5,
  duration: '20s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

// ---
// One client per VU, created in the init context. Code out here runs once for each
// virtual user, so every VU gets its own object and its own token.
const api = new QuickPizzaClient(BASE_URL);

export default function () {
  // ---
  // The test now reads like the user story. No URLs, no headers, no JSON.stringify,
  // no status codes. When the API changes a path you fix one line in the client and
  // every test that uses it is fixed.
  const username = `client_${__VU}_${__ITER}_${Date.now()}`;
  api.register(username, 'Pizza-123!');
  api.login(username, 'Pizza-123!');
  sleep(1);

  // ---
  // Correlation is still here, it just got shorter: the pizza comes back as an object
  // and its id goes straight into the next call.
  const pizza = api.orderPizza({ mustBeVegetarian: true });
  sleep(2);
  const ratingId = api.ratePizza(pizza.id, 5);

  // ---
  // Read the rating back and compare. The client returns parsed data, so the test
  // can make its own business assertions on top of the client's status checks.
  const rating = api.getRating(ratingId);
  if (rating.pizza_id !== pizza.id) {
    console.error(`rating ${ratingId} points at pizza ${rating.pizza_id}, expected ${pizza.id}`);
  }

  // ---
  // What we gained: one place for headers, tags, expected statuses and error logging.
  // What to watch: do not hide the load model in the client. Think time, VUs and
  // scenarios stay in the test file, where the reader looks for them.
  // Later, this helper and client grow into a full framework.
  api.deleteRating(ratingId);
  sleep(1);
}
