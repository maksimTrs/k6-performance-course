// GET requests and reading the response
// Run:  k6 run 04_get_requests.js

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
// The demo user's token. It is public (QuickPizza's own examples print it).
const TOKEN = 'abcdef0123456789';

export const options = { vus: 1, iterations: 1 };

// ---
// http.get(url) sends the request and WAITS for the reply. It returns a
// response object. The four parts you read most:
//   res.status            the HTTP status code, a number
//   res.body              the body as text
//   res.headers           an object; header names are written Like-This
//   res.timings.duration  time for this request in milliseconds


  // ---
  // The body is text. To use the data, parse it. res.json() does
  // JSON.parse for you. You can also pass a path to pick one value.
  // Trap: res.json() throws if the body is not JSON, for example an HTML
  // error page. Check the status first when that can happen.


  // ---
  // Most endpoints need to know who you are. /api/doughs without a token
  // answers 401. The second argument of http.get is "params": headers,
  // tags, timeout and more.


  // ---
  // Loop over the parsed data like any JavaScript array.
  // Note the field name: this API returns "ID" in capitals.


  // ---
  // Path parameters are part of the URL. Use a template string.
  // The type must be one of: olive_oil, tomato, mozzarella, topping.


  // ---
  // A wrong type gives 400. k6 does not stop on an error status: the
  // script keeps running and counts the request in http_req_failed.
  // Nothing checks the answers yet. That is the next lesson.
