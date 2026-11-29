// Batch and parallel requests
// Run: k6 run 08_batch_parallel.js
// QuickPizza endpoints used: GET /api/delay/{seconds} (answers after that long),
// and the catalog endpoints /api/doughs /api/tools /api/quotes /api/names.

// --- keep
// Imports, base URL, auth header with QuickPizza's anonymous token.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

export default function () {
  // ---
  // A VU runs your code top to bottom. Each http.get WAITS for its answer before
  // the next line runs. Four requests of half a second each take about two seconds.
  let started = Date.now();
  for (let i = 0; i < 4; i++) {
    http.get(`${BASE_URL}/api/delay/0.5`, { tags: { name: 'delay-sequential' } });
  }
  console.log(`4 requests one after another: ${Date.now() - started} ms`);

  // ---
  // A browser does not work like that. It opens several connections and loads the
  // parts of a page at the same time. http.batch does the same: the requests leave
  // together and the call returns when ALL of them are back.
  started = Date.now();
  const same = http.batch([
    ['GET', `${BASE_URL}/api/delay/0.5`, null, { tags: { name: 'delay-batch' } }],
    ['GET', `${BASE_URL}/api/delay/0.5`, null, { tags: { name: 'delay-batch' } }],
    ['GET', `${BASE_URL}/api/delay/0.5`, null, { tags: { name: 'delay-batch' } }],
    ['GET', `${BASE_URL}/api/delay/0.5`, null, { tags: { name: 'delay-batch' } }],
  ]);
  console.log(
    `4 requests in one batch: ${Date.now() - started} ms, statuses ${same.map((r) => r.status)}`,
  );

  // ---
  // Give the batch an object and you get the responses back under the same names.
  // That reads better than responses[2]. This is the page-load pattern: one page
  // needs doughs, tools, quotes and names at once.
  const page = http.batch({
    doughs: { method: 'GET', url: `${BASE_URL}/api/doughs`, params: params },
    tools: { method: 'GET', url: `${BASE_URL}/api/tools`, params: params },
    quotes: { method: 'GET', url: `${BASE_URL}/api/quotes`, params: params },
    names: { method: 'GET', url: `${BASE_URL}/api/names`, params: params },
  });
  check(page, {
    'all four parts loaded': (p) => Object.values(p).every((r) => r.status === 200),
    'doughs came back': (p) => p.doughs.json('doughs').length > 0,
  });

  // ---
  // A batch can mix methods and bodies. Each entry is a full request.
  const mixed = http.batch([
    { method: 'GET', url: `${BASE_URL}/api/tools`, params: params },
    {
      method: 'POST',
      url: `${BASE_URL}/api/pizza`,
      body: JSON.stringify({ maxNumberOfToppings: 3 }),
      params: { headers: { ...params.headers, 'Content-Type': 'application/json' } },
    },
  ]);
  check(mixed, { 'GET and POST both 200': (m) => m[0].status === 200 && m[1].status === 200 });

  // ---
  // Two things people get wrong. One: a batch is still ONE virtual user. It is not a
  // way to make more load, it is a way to model one user who loads things in parallel.
  // Two: there is a ceiling. The options batch (20) and batchPerHost (6) limit how many
  // run at once. Ten requests to one host go out as 6, then 4, so it takes two rounds.
  started = Date.now();
  const ten = [];
  for (let i = 0; i < 10; i++)
    ten.push(['GET', `${BASE_URL}/api/delay/0.5`, null, { tags: { name: 'delay-batch-10' } }]);
  http.batch(ten);
  console.log(`10 requests in one batch, 6 per host at a time: ${Date.now() - started} ms`);
}
