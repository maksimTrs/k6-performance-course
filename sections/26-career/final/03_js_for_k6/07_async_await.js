// JavaScript for k6: promises and async/await.
// Run: k6 run 07_async_await.js
import http from 'k6/http';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

// ---
// http.get is synchronous: the VU waits on that line until the response is back.
// Most protocol tests need nothing else. Async matters for the browser module,
// WebSockets, timers, and when you want requests to overlap.
function plain() {
  const res = http.get(`${BASE_URL}/api/quotes`);
  return res.status;
}

// ---
// http.asyncRequest returns a promise: a ticket for a response that is not here yet.
// "await" waits for the ticket and gives you the response.
// await is only allowed inside a function marked async.
async function oneAtATime() {
  const doughs = await http.asyncRequest('GET', `${BASE_URL}/api/doughs`, null, params);
  const tools = await http.asyncRequest('GET', `${BASE_URL}/api/tools`, null, params);
  return [doughs.status, tools.status];
}

// ---
// Start both requests first, then wait for both: they run at the same time,
// like a page that loads two API calls in parallel.
// Promise.all gives the results back in the order you listed them.
// QuickPizza answers in under a millisecond on localhost, so the two timings
// printed below look alike; with a real network the second is about half.
async function together() {
  const pending = [
    http.asyncRequest('GET', `${BASE_URL}/api/doughs`, null, params),
    http.asyncRequest('GET', `${BASE_URL}/api/tools`, null, params),
  ];
  const [doughs, tools] = await Promise.all(pending);
  return [doughs.status, tools.status];
}

// ---
// The default function may be async. k6 waits for it to finish before it
// counts the iteration as done.
export default async function () {
  console.log('plain:', plain());

  let t = Date.now();
  console.log('one at a time:', await oneAtATime(), `${Date.now() - t} ms`);
  t = Date.now();
  console.log('together     :', await together(), `${Date.now() - t} ms`);

  // ---
  // The mistake everyone makes once: forgetting await.
  // You then hold the promise, not the response, and .status is undefined.
  // In a browser test this is why a click "did nothing".
  const forgot = http.asyncRequest('GET', `${BASE_URL}/api/quotes`);
  console.log('without await:', forgot.status, '| it is a', forgot.constructor.name);
  const res = await forgot;
  console.log('with await   :', res.status);
}
