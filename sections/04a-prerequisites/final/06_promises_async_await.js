// Promises and async/await, just enough
// Run:  k6 run -q --summary-mode=disabled 06_promises_async_await.js
// QuickPizza's /api/delay/1s answers after one second, so waiting is visible.

// --- keep
// Not typed on camera. One user, one run, and the address.
import http from 'k6/http';

export const options = { vus: 1, iterations: 1 };
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const SLOW = `${BASE_URL}/api/delay/1s`;

// ---
// Most of k6 is synchronous: http.get stops the virtual user on that line
// until the answer is back. Two slow calls in a row take about two seconds.
// That is what we want in a load test: one user does one thing at a time.
function oneAfterTheOther() {
  const a = http.get(SLOW);
  const b = http.get(SLOW);
  return [a.status, b.status];
}

// ---
// Some functions cannot wait on the line. They hand you a PROMISE instead:
// a receipt for a result that is not here yet. http.asyncRequest is one,
// and almost every command of the k6 browser module is one too.
// await waits for the receipt and gives you the real result.
// await is only allowed inside a function marked async.
async function withAwait() {
  const res = await http.asyncRequest('GET', SLOW);
  return res.status;
}

// ---
// Start both requests first, then wait for both with Promise.all.
// They run at the same time, like a web page that loads two API calls
// together, so the pair takes about one second instead of two.
// The results come back in the order you listed them.
async function together() {
  const pending = [http.asyncRequest('GET', SLOW), http.asyncRequest('GET', SLOW)];
  const [a, b] = await Promise.all(pending);
  return [a.status, b.status];
}

// ---
// You can make your own promise. setTimeout runs a function later; the
// promise is "resolved" (fulfilled) when it does. Here: a 300 ms timer.
function later(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

// ---
// The default function may be async too. k6 waits for it to finish
// before it counts the iteration as done.
export default async function () {
  let t = Date.now();
  console.log('one after the other:', oneAfterTheOther(), `${Date.now() - t} ms`);
  t = Date.now();
  console.log('with await         :', await withAwait(), `${Date.now() - t} ms`);
  t = Date.now();
  console.log('together           :', await together(), `${Date.now() - t} ms`);
  console.log('our own promise    :', await later(300, 'timer done'));

  // ---
  // The mistake everyone makes once: forgetting await. You then hold the
  // promise, not the response, so .status is undefined. In a browser test
  // this is the click that "did nothing". The rule: if a function gives
  // you a promise, put await in front of it.
  const forgot = http.asyncRequest('GET', `${BASE_URL}/api/quotes`);
  console.log(`without await: status ${forgot.status} (it is a ${forgot.constructor.name})`);
  const res = await forgot;
  console.log(`with await:    status ${res.status}`);
}
