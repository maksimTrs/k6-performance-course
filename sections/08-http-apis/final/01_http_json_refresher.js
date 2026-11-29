// HTTP and JSON refresher for testers
// Run: k6 run 01_http_json_refresher.js
// Target: QuickPizza on http://localhost:3333 (one VU, one iteration: we are reading, not loading)

// --- keep
// Imports and the base URL. One place to change the target for every request.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// --- keep
// QuickPizza wants to know who is calling. This header carries its ready-made
// anonymous token. Tokens get their own lesson; for now it is just a header we send.
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

export default function () {
  // ---
  // A request is four things: a METHOD, a URL, HEADERS and an optional BODY.
  // GET has no body. k6 gives back a Response object for every request.
  // Start by printing the two things you read first: the status code and its text.
  const res = http.get(`${BASE_URL}/api/tools`, params);
  console.log(`status: ${res.status} ${res.status_text}`);

  // ---
  // Status codes come in families. 2xx worked, 3xx go elsewhere, 4xx YOU sent
  // something wrong, 5xx the SERVER broke. The same URL without our header is a 401:
  // our mistake. In a load test 4xx usually means a script bug and 5xx usually means
  // the system is in trouble. Do not mix them up.
  const noHeader = http.get(`${BASE_URL}/api/tools`);
  const broken = http.get(`${BASE_URL}/api/status/503`);
  console.log(
    `4xx: ${noHeader.status} ${noHeader.status_text} | 5xx: ${broken.status} ${broken.status_text}`,
  );

  // ---
  // Response headers describe the body. Content-Type tells you how to read it.
  // The body itself always arrives as TEXT. It is a string, not an object yet.
  console.log(`content-type: ${res.headers['Content-Type']}`);
  console.log(`body is a ${typeof res.body}: ${res.body}`);

  // ---
  // JSON is text with rules: objects {}, arrays [], strings, numbers, true/false/null.
  // res.json() parses that text into a real JavaScript value you can walk.
  // Trap: calling res.json() on a body that is not JSON throws and kills the iteration.
  const data = res.json();
  console.log(`tools is an array of ${data.tools.length}, first one: ${data.tools[0]}`);

  // ---
  // Query parameters travel in the URL after the question mark, joined by &.
  // This endpoint echoes them back, so we can see what the server received.
  // Trap: values with spaces or & must be encoded, so use encodeURIComponent.
  const crust = encodeURIComponent('thin & crispy');
  const echo = http.get(`${BASE_URL}/api/json?size=large&crust=${crust}`);
  console.log(`server saw: ${echo.body}`);

  // ---
  // Request headers go in the second argument, the params object, as we did above.
  // This endpoint echoes the headers it received. Note the User-Agent k6 adds for us.
  const custom = { headers: { Accept: 'application/json', 'X-Course': 'k6-masterclass' } };
  const hdrs = http.get(`${BASE_URL}/api/headers`, custom);
  console.log(`server saw headers: ${JSON.stringify(hdrs.json('headers'))}`);

  // ---
  // Timing lives on the response too. duration = sending + waiting + receiving.
  // Finish with checks, so the run says in one line whether the basics held.
  console.log(
    `duration: ${res.timings.duration.toFixed(2)} ms, waiting: ${res.timings.waiting.toFixed(2)} ms`,
  );
  check(res, {
    'status is 200': (r) => r.status === 200,
    'body is JSON': (r) => r.headers['Content-Type'].includes('application/json'),
    'tools is not empty': (r) => r.json('tools').length > 0,
  });
}
