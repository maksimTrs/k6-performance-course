// From SLO to thresholds: writing the gate
// An SLO is a promise in plain words:
//   "99.5% of browse requests succeed, and 95% of them answer within 200 ms."
// A threshold is the same promise in k6 syntax. This file turns one into the other.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 12_slo_to_thresholds.js ; echo "exit code: $?"
//   k6 run -e DEGRADE=1 12_slo_to_thresholds.js ; echo "exit code: $?"    the order flow gets slow

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Rate } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const DEGRADE = __ENV.DEGRADE === '1';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// The SLO document, as data. One entry per user-facing flow.
// availability: percent of requests that must succeed.
// latency: [percent of requests, limit in ms]. Two lines mean two promises.
// Keep this table next to the test, and review it with the product owner.


// ---
// The SLI as a metric. An SLI is "good events / all events".
// A request is GOOD when it succeeded AND was fast enough.
// One Rate per test, tagged by flow, gives exactly that number.


// ---
// The translation. Every request will carry a tag slo=<flow>.
//   availability 99.5%      -> http_req_failed{slo:x}: rate < 0.005
//   95% within 200 ms       -> http_req_duration{slo:x}: p(95) < 200
// The error budget is 100 minus availability. We also add a breaker:
// if failures reach ten times the budget, stop the test, the release is dead.


// ---
// The gate is generated, not typed. Change the SLO table and the gate follows.
// The count rule guards against a run too small to prove anything:
// with 20 requests, p(99) is just the slowest one.


// ---
// A wrapper for every request: it adds the slo tag and feeds the SLI.
// The limit for "fast enough" is the first latency line of that flow.


// ---
// DEGRADE=1 adds a slow call to the order flow, as a bad release would.
// Only the order rules turn red. The gate tells you which promise is broken.
