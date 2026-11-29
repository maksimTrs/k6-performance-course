// Random strings, random items, unique users (k6-utils)
// Run: k6 run 02_random_helpers.js

// ---
// k6-utils is a small jslib module with the random helpers every script needs.
// Import by URL with a pinned version, and import only the functions you use.
import {
  randomString,
  randomIntBetween,
  randomItem,
  uuidv4,
} from 'https://jslib.k6.io/k6-utils/1.6.0/index.js';

// --- keep
// The usual imports and a small run: 3 VUs, 2 iterations each.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: { demo: { executor: 'per-vu-iterations', vus: 3, iterations: 2 } },
};

// --- keep
// Choices a customer could make. Plain arrays in the init context are fine when small.
const TOOLS = ['Knife', 'Pizza cutter', 'Scissors'];
const DIETS = [{ mustBeVegetarian: true }, { mustBeVegetarian: false }];

export default function () {
  // ---
  // The four helpers. randomString(length, optional alphabet), randomIntBetween(min, max)
  // with both ends included, randomItem(array), and uuidv4() for an id that is unique
  // everywhere without any coordination.
  console.log(
    `string=${randomString(8)} digits=${randomString(6, '0123456789')} int=${randomIntBetween(1, 5)} uuid=${uuidv4()}`,
  );

  // ---
  // A unique user. Random alone is "probably unique": two VUs can draw the same string,
  // and then one registration fails with 400 for no real reason.
  // Build names from something that IS unique (VU id and iteration) and add random
  // characters only to stay unique across runs. QuickPizza allows 32 characters.
  const username = `u${__VU}i${__ITER}_${randomString(10)}`;
  const reg = http.post(
    `${BASE_URL}/api/users`,
    JSON.stringify({ username: username, password: `Pw-${randomString(12)}` }),
    { headers: JSON_HEADERS },
  );
  check(reg, { 'unique user registered (201)': (r) => r.status === 201 });

  // ---
  // Random choices make VUs behave differently, like real customers do.
  // If every VU sends the same request the server answers from cache and the test
  // measures the cache, not the system.
  const order = { ...randomItem(DIETS), excludedTools: [randomItem(TOOLS)] };
  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(order), {
    headers: { ...JSON_HEADERS, Authorization: 'Token abcdef0123456789' },
  });
  check(pizza, { 'pizza ordered (200)': (r) => r.status === 200 });

  // ---
  // Random numbers shape behaviour too. Most people give 4 or 5 stars; few give 1.
  // A weighted pick is one line: draw 1-100 and cut it into slices.
  const draw = randomIntBetween(1, 100);
  const stars = draw <= 60 ? 5 : draw <= 85 ? 4 : draw <= 95 ? 3 : randomIntBetween(1, 2);
  console.log(
    `VU ${__VU} iter ${__ITER}: user=${username} order=${JSON.stringify(order)} stars=${stars}`,
  );

  // ---
  // The trade-off: random data cannot be replayed. When a run fails you cannot send
  // the same values again. So log the values that matter, as above, or use data files
  // (next lessons) when you need the exact same input every run.
  check(stars, { 'stars between 1 and 5': (s) => s >= 1 && s <= 5 });
}
