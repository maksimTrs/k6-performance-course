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


  // ---
  // A browser does not work like that. It opens several connections and loads the
  // parts of a page at the same time. http.batch does the same: the requests leave
  // together and the call returns when ALL of them are back.


  // ---
  // Give the batch an object and you get the responses back under the same names.
  // That reads better than responses[2]. This is the page-load pattern: one page
  // needs doughs, tools, quotes and names at once.


  // ---
  // A batch can mix methods and bodies. Each entry is a full request.


  // ---
  // Two things people get wrong. One: a batch is still ONE virtual user. It is not a
  // way to make more load, it is a way to model one user who loads things in parallel.
  // Two: there is a ceiling. The options batch (20) and batchPerHost (6) limit how many
  // run at once. Ten requests to one host go out as 6, then 4, so it takes two rounds.
