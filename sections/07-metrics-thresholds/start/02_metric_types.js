// Counter, gauge, rate, trend
// k6 has exactly four metric types. Every built-in metric is one of them.
// Target: QuickPizza, POST /api/pizza
//
//   k6 run 02_metric_types.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter, Gauge, Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// COUNTER: a sum that only goes up. "How many?"
// The summary shows the total and the rate per second.
// Built-in examples: http_reqs, iterations, data_sent.


// ---
// GAUGE: keeps the LAST value, plus the lowest and highest it saw.
// "What is it right now?" Built-in examples: vus, vus_max.
// It has no average. Do not use it for response times.


// ---
// RATE: the share of values that were true. "What percentage?"
// You add true or false. Built-in examples: http_req_failed, checks.


// ---
// TREND: collects every value and gives min, max, avg, median, percentiles.
// "How is it distributed?" Built-in examples: http_req_duration.
// The second argument says if the values are time. Calories are not time,
// so we leave it out and k6 prints plain numbers without "ms".


// ---
// A second trend, this time for time values, so you see the difference:
// with `true` the summary prints ms and s instead of bare numbers.


// ---
// Each type has its own words in a threshold. This is the same list you
// will use in the next lessons: count, value, rate, and avg / p(95) / max.


// ---
// Feed all four from one response, so you can compare how each type
// turns the same pizzas into a different kind of number.
