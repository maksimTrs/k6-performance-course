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


// ---
// http.asyncRequest returns a promise: a ticket for a response that is not here yet.
// "await" waits for the ticket and gives you the response.
// await is only allowed inside a function marked async.


// ---
// Start both requests first, then wait for both: they run at the same time,
// like a page that loads two API calls in parallel.
// Promise.all gives the results back in the order you listed them.
// QuickPizza answers in under a millisecond on localhost, so the two timings
// printed below look alike; with a real network the second is about half.


// ---
// The default function may be async. k6 waits for it to finish before it
// counts the iteration as done.


  // ---
  // The mistake everyone makes once: forgetting await.
  // You then hold the promise, not the response, and .status is undefined.
  // In a browser test this is why a click "did nothing".
