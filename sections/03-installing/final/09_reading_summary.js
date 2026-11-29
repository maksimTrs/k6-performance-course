// Reading the end-of-test summary line by line
// Run:  k6 run 09_reading_summary.js
// Then: k6 run --summary-mode full 09_reading_summary.js
// The annotated output is in 09_summary_annotated.md.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A slightly bigger test than the first one, so every part of the summary
// has something in it: 5 users for 10 seconds.
// The threshold adds the THRESHOLDS block at the top of the summary.
// Thresholds get their own section later. Here we only need one to read.
export const options = {
  vus: 5,
  duration: '10s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
  },
};

// ---
// Two requests per iteration. The first is a plain GET.
// The check adds the "checks" lines to the summary. Checks come later too.
export default function () {
  const quotes = http.get(`${BASE_URL}/api/quotes`);
  check(quotes, { 'quotes: status 200': (r) => r.status === 200 });

  // ---
  // The second request is sent WITHOUT a login token, so the API answers
  // 401. It is here on purpose: it puts a non-zero number in
  // http_req_failed and a red cross in the checks, so you learn what a
  // failure looks like in the summary before you meet one by accident.
  const doughs = http.get(`${BASE_URL}/api/doughs`);
  check(doughs, { 'doughs: status 200': (r) => r.status === 200 });

  // ---
  // One second of think time. Remember it when you read
  // iteration_duration: that number includes this sleep.
  // http_req_duration does not.
  sleep(1);
}

// ---
// Reading order for any summary:
//   1. THRESHOLDS   did the test pass? green tick or red cross per rule
//   2. checks       were the answers correct?
//   3. http_req_failed    how many requests got an error status
//   4. http_req_duration  how fast, as percentiles, not the average
//   5. http_reqs and iterations   did the test send the load you planned
// People often read only number 4. A test that returned errors very
// quickly has a beautiful number 4.
