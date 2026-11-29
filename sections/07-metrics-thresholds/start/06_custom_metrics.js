// Custom metrics: counter, rate, trend, with a practical example
// http_req_duration measures single requests. A business cares about the
// whole order: "how long until a customer has a pizza AND rated it?"
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 06_custom_metrics.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// Three metrics that describe the ORDER, not the HTTP calls.
// Trend with `true`: the values are time, so k6 prints them as ms and s.
// Create metrics in the init stage, at the top level. k6 does not allow
// creating a metric inside the default function.


// ---
// Now the business rules read like the requirement document:
// 95% of orders finish within 400 ms, 99% of orders succeed,
// and the test must have completed at least 30 orders to mean anything.
// The last one protects you from a "green" test that barely ran.


// ---
// One order = two requests. We take the time at the start and at the end
// and add the difference to the trend. Think time is NOT inside the flow:
// we want system time, not the time a person spends reading.


  // ---
  // add(value, tags): the second argument tags this one sample.
  // That gives us the same metric split by diet, for free.


// ---
// The Rate gets true or false for EVERY attempt, so failures are counted too.
// The common mistake is to add only the successes. Then the rate is always 100%.
