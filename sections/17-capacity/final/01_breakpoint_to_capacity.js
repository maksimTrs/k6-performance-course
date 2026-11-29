// From breakpoint to capacity number
// Target: the capacity lab (one SlowShop instance limited to ONE CPU):
//   docker compose -p capacity -f ../scale/compose.yaml up -d
// Run:  k6 run 01_breakpoint_to_capacity.js
//       k6 run -e BASE_URL=http://localhost:18092 01_breakpoint_to_capacity.js   (two instances)
// Read: the THRESHOLDS block. The capacity number is the LAST step where both lines pass.
// A breakpoint test tells you where the system breaks. A capacity number is smaller:
// it is the highest load at which the system still keeps its promise (the SLO).

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
const BASE = __ENV.BASE_URL || 'http://localhost:18091';
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// ---
// The staircase. Each step holds one request rate long enough to get a
// stable p95. A smooth ramp finds the breaking point too, but it cannot tell
// you "at 1500 requests per second the p95 was X", because the rate never stands still.
const START = Number(__ENV.START || 500);
const STEP = Number(__ENV.STEP || 500);
const STEPS = Number(__ENV.STEPS || 8);
const HOLD = Number(__ENV.HOLD || 15);

// ---
// The SLO we measure against. Write it down BEFORE the test.
// Capacity without an SLO is meaningless: every system can do more
// requests per second if nobody cares how slow or how broken they are.
const SLO_P95_MS = Number(__ENV.SLO_P95_MS || 100);
const SLO_ERROR_RATE = 0.01;

// ---
// Build one scenario per step, each tagged with its rate, and one pair of
// thresholds per step. k6 then reports pass or fail for every step
// separately. The tag is the trick: thresholds can filter on any tag.
const WARMUP = 10;
const scenarios = {
  // A Java service is slow for its first seconds (the JIT compiler is still
  // working). Warm it up first, with NO thresholds on this part.
  warmup: { executor: 'constant-arrival-rate', rate: START, timeUnit: '1s', duration: `${WARMUP}s`, preAllocatedVUs: 50, maxVUs: 400, tags: { step: 'warmup' } },
};
const thresholds = {};
for (let i = 0; i < STEPS; i++) {
  const rate = START + i * STEP;
  const step = String(rate).padStart(5, '0');
  scenarios[`step_${step}`] = {
    executor: 'constant-arrival-rate',
    rate,
    timeUnit: '1s',
    duration: `${HOLD}s`,
    startTime: `${WARMUP + i * HOLD}s`,
    preAllocatedVUs: 200,
    maxVUs: 400,
    tags: { step },
  };
  thresholds[`http_req_duration{step:${step}}`] = [`p(95)<${SLO_P95_MS}`];
  thresholds[`http_req_failed{step:${step}}`] = [`rate<${SLO_ERROR_RATE}`];
}
// ---
// Dropped iterations get a step filter too. If k6 could not start the
// requests, the delivered rate was lower than the step says, and a "pass"
// at that step would be a lie. We allow 1 percent of the step.
for (const name of Object.keys(scenarios).filter((n) => n !== 'warmup')) {
  const planned = scenarios[name].rate * HOLD;
  thresholds[`dropped_iterations{scenario:${name}}`] = [`count<${Math.ceil(planned * 0.01)}`];
}
export const options = { scenarios, thresholds, summaryTrendStats: ['med', 'p(95)', 'max'] };

// ---
// A small realistic mix: most users look at lists, some open a product.
// The capacity number belongs to THIS mix. Change the mix and you must
// measure again.
export default function () {
  const res = Math.random() < 0.7
    ? http.get(`${BASE}/api/products?page=${rnd(1, 100)}&size=20`, { tags: { name: 'GET /api/products' }, timeout: '5s' })
    : http.get(`${BASE}/api/products/${rnd(1, 10000)}`, { tags: { name: 'GET /api/products/:id' }, timeout: '5s' });
  check(res, { 'status is 200': (r) => r.status === 200 });
}
