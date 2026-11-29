// Expected statuses and responseCallback
// Run: k6 run 12_expected_statuses_response_callback.js
// QuickPizza: GET /api/status/{code} answers with exactly that status code.

// --- keep
// Imports and base URL.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// By default k6 marks a response as FAILED when its status is outside 200-399.
// That feeds http_req_failed and the expected_response tag. A threshold on
// http_req_failed is the simplest health gate there is, so it must count the right things.
export const options = {
  thresholds: {
    http_req_failed: ['rate<0.30'],
    'http_req_duration{expected_response:true}': ['p(95)<500'],
  },
};

// ---
// Some non-2xx answers are correct. "Is this username free?" answers 404 when it is.
// A negative test WANTS a 401. Counting those as failures hides real failures in noise.
// setResponseCallback changes the rule for every request that follows:
// here 200 to 399 and 404 are expected. Ranges and single codes can be mixed.
http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 404));

export default function () {
  // ---
  // Three requests under the new global rule. 200 and 404 are expected now.
  // 503 is not, so it is the only one that counts as failed.
  const ok = http.get(`${BASE_URL}/api/status/200`);
  const notFound = http.get(`${BASE_URL}/api/status/404`);
  const down = http.get(`${BASE_URL}/api/status/503`);
  check(notFound, { '404 is the answer we wanted': (r) => r.status === 404 });

  // ---
  // One request can carry its own rule in params. This negative test expects 401
  // and only 401. Trap: if the API ever answers 200 here, the request is now FAILED.
  // That is correct: a login check that lets everyone in is a failure.
  const denied = http.get(`${BASE_URL}/api/ratings`, {
    responseCallback: http.expectedStatuses(401),
  });
  check(denied, { 'no token: 401': (r) => r.status === 401 });

  // ---
  // The reverse case. A 200 that should have been a 401 is marked as failed.
  const leak = http.get(`${BASE_URL}/api/status/200`, {
    responseCallback: http.expectedStatuses(401),
    tags: { name: 'should-be-401' },
  });
  console.log(
    `statuses: ${ok.status} ${notFound.status} ${down.status} ${denied.status} ${leak.status}`,
  );

  // ---
  // null switches the classification off for one request: it is left out of
  // http_req_failed completely and gets no expected_response tag.
  // Use it for calls you do not want in the error rate at all, like a probe.
  http.get(`${BASE_URL}/api/status/500`, { responseCallback: null });

  // ---
  // Predict the summary before you read it: 6 requests, 5 of them classified, 2 failed
  // (the 503 and the leaked 200). 2 out of 5 is 40%, above our 30% gate, so this run
  // FAILS its threshold on purpose. Checks and the callback do different jobs:
  // checks validate the content, the callback decides the error rate.
  console.log('expect in the summary: http_reqs 6, http_req_failed 40.00% 2 out of 5');
}
