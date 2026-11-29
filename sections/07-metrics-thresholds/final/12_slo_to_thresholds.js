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
const SLO = {
  browse: { availability: 99.5, latency: [[95, 200], [99, 500]] },
  order: { availability: 99.9, latency: [[95, 400], [99, 800]] },
};

// ---
// The SLI as a metric. An SLI is "good events / all events".
// A request is GOOD when it succeeded AND was fast enough.
// One Rate per test, tagged by flow, gives exactly that number.
const good = new Rate('slo_good_requests');

// ---
// The translation. Every request will carry a tag slo=<flow>.
//   availability 99.5%      -> http_req_failed{slo:x}: rate < 0.005
//   95% within 200 ms       -> http_req_duration{slo:x}: p(95) < 200
// The error budget is 100 minus availability. We also add a breaker:
// if failures reach ten times the budget, stop the test, the release is dead.
function thresholdsFrom(slo) {
  const out = {};
  for (const [flow, target] of Object.entries(slo)) {
    const budget = (100 - target.availability) / 100;
    out[`http_req_failed{slo:${flow}}`] = [
      `rate<${budget.toFixed(4)}`,
      { threshold: `rate<${(budget * 10).toFixed(4)}`, abortOnFail: true, delayAbortEval: '5s' },
    ];
    out[`http_req_duration{slo:${flow}}`] = target.latency.map(([pct, ms]) => `p(${pct})<${ms}`);
    out[`slo_good_requests{slo:${flow}}`] = [`rate>${target.latency[0][0] / 100}`];
  }
  return out;
}

// ---
// The gate is generated, not typed. Change the SLO table and the gate follows.
// The count rule guards against a run too small to prove anything:
// with 20 requests, p(99) is just the slowest one.
export const options = {
  scenarios: {
    browse: { executor: 'constant-arrival-rate', rate: 20, timeUnit: '1s', duration: '15s', preAllocatedVUs: 10, exec: 'browse' },
    order: { executor: 'constant-arrival-rate', rate: 5, timeUnit: '1s', duration: '15s', preAllocatedVUs: 10, exec: 'order' },
  },
  thresholds: {
    ...thresholdsFrom(SLO),
    http_reqs: ['count>=300'],
    dropped_iterations: ['count==0'],
  },
};

// ---
// A wrapper for every request: it adds the slo tag and feeds the SLI.
// The limit for "fast enough" is the first latency line of that flow.
function measured(flow, res) {
  const limit = SLO[flow].latency[0][1];
  good.add(res.status < 400 && res.timings.duration < limit, { slo: flow });
  return res;
}

export function browse() {
  measured('browse', http.get(`${BASE}/api/quotes`, { tags: { slo: 'browse' } }));
}

// ---
// DEGRADE=1 adds a slow call to the order flow, as a bad release would.
// Only the order rules turn red. The gate tells you which promise is broken.
export function order() {
  const url = DEGRADE ? `${BASE}/api/delay/0.6` : `${BASE}/api/pizza`;
  const res = DEGRADE
    ? http.get(url, { tags: { slo: 'order' } })
    : http.post(url, JSON.stringify({}), { ...JSON_AUTH, tags: { slo: 'order' } });
  measured('order', res);
}
