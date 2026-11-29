// Assignment solution: the quality gate for the QuickPizza order flow.
//
//   k6 run solution.js ; echo "exit code: $?"                                      0
//   k6 run -e BREAK=1 solution.js ; echo "exit code: $?"                           99
//   k6 run -e BASE_URL=http://localhost:18099 solution.js ; echo "exit code: $?"   108

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const BREAK = __ENV.BREAK === '1';
const HEADERS = { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' };

// ---
// The SLO table from the brief, as data. The thresholds are generated from it.
const SLO = {
  recommend: { availability: 99.5, latency: [[95, 300], [99, 600]] },
  rate: { availability: 99.9, latency: [[95, 200]] },
  read: { availability: 99.5, latency: [[95, 100]] },
};

function sloThresholds() {
  const out = {};
  for (const [flow, t] of Object.entries(SLO)) {
    out[`http_req_failed{flow:${flow}}`] = [`rate<${((100 - t.availability) / 100).toFixed(4)}`];
    out[`http_req_duration{flow:${flow}}`] = t.latency.map(([pct, ms]) => `p(${pct})<${ms}`);
  }
  return out;
}

// ---
// Business metrics for the whole order.
const orderDuration = new Trend('order_duration', true);
const orderOk = new Rate('order_ok');

// ---
// Open model: 10 orders per second. One order takes about 0.1 s, so about
// 1 VU is busy. 10 pre-allocated VUs leave plenty of room.
export const options = {
  scenarios: {
    orders: { executor: 'constant-arrival-rate', rate: 10, timeUnit: '1s', duration: '20s', preAllocatedVUs: 10, maxVUs: 30 },
  },
  thresholds: {
    ...sloThresholds(),
    order_duration: ['p(95)<600'],
    order_ok: ['rate>0.99'],
    checks: ['rate>0.99'],
    dropped_iterations: ['count==0'],
    iterations: ['count>=190'],
    http_req_failed: [{ threshold: 'rate<0.20', abortOnFail: true, delayAbortEval: '5s' }],
  },
};

// ---
// Do not start the load when the target is not ready. Exit code 108.
export function setup() {
  const res = http.get(`${BASE}/ready`, { tags: { name: 'GET /ready' }, timeout: '5s' });
  if (res.status !== 200) {
    exec.test.abort(`${BASE} is not ready (status ${res.status})`);
  }
}

// ---
// One order: recommend, read, rate. Each request carries its flow tag.
// The read step gets a fixed name, so all ids share one time series.
export default function () {
  const started = Date.now();
  const pizza = http.post(`${BASE}/api/pizza`, JSON.stringify({}), { headers: HEADERS, tags: { flow: 'recommend' } });
  const id = pizza.json('pizza.id');

  // BREAK=1: three reads out of ten hit an endpoint that always answers 500.
  const broken = BREAK && Math.random() < 0.3;
  const readUrl = broken ? `${BASE}/api/status/500` : `${BASE}/api/pizza/${id}`;
  const read = http.get(readUrl, { headers: HEADERS, tags: { flow: 'read', name: 'GET /api/pizza/:id' } });

  const rating = http.post(`${BASE}/api/ratings`, JSON.stringify({ stars: 5, pizza_id: id }), {
    headers: HEADERS,
    tags: { flow: 'rate' },
  });

  // ---
  // Judge the order as a whole and feed the business metrics.
  const ok = check(null, {
    'recommend is 200': () => pizza.status === 200,
    'read is 200': () => read.status === 200,
    'rate is 201': () => rating.status === 201,
  });
  orderOk.add(ok);
  orderDuration.add(Date.now() - started);
}
