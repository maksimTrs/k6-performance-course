// Keeping gates from flaking
//
// A gate that goes red for no reason gets ignored, and then it is worth nothing.
// This script holds the habits that keep a performance gate believable.
//
//   k6 run 05_stable_gates.js                          # stable, exit code 0
//   k6 run -e INJECT_DELAY=0.8 05_stable_gates.js      # a real regression, exit code 99
//   k6 run -e BREAK=1 05_stable_gates.js               # app is down: stops in seconds
//   ./05_retry_once.sh                                 # the only retry rule we allow
//
// Target: QuickPizza on http://localhost:3333 (local only).

// --- keep
// Imports and the target. Already there, not typed.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';
const INJECT_DELAY = __ENV.INJECT_DELAY || '';
// BREAK=1 sends every request to an endpoint that answers 503.
const PIZZA_PATH = __ENV.BREAK ? '/api/status/503' : '/api/pizza';

// ---
// Habit 1: warm up first, and do not judge the warm-up.
// The first seconds after a deploy are slow for boring reasons: cold caches,
// lazy connections, a JIT compiler still at work in languages that have one. Those requests belong in the
// test, but not in the verdict. So the load is split into two scenarios.
// Habit 2: use an arrival-rate executor for the measured part.
// It sends a fixed number of requests per second no matter how slowly the app
// answers. With plain VUs a slow app receives less load, and the numbers of
// two runs are no longer comparable.
export const options = {
  scenarios: {
    warmup: {
      executor: 'constant-arrival-rate',
      rate: 5,
      timeUnit: '1s',
      duration: '5s',
      preAllocatedVUs: 10,
    },
    steady: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: __ENV.DURATION || '15s',
      preAllocatedVUs: 40,
      startTime: '5s', // begins when the warm-up ends
    },
  },

  // ---
  // Habit 3: put the thresholds on the measured scenario only.
  // k6 tags every sample with the scenario name, so `{scenario:steady}` selects
  // the samples that count. Use a percentile, never max: one slow request out
  // of a thousand is noise, and max turns that noise into a red build.
  thresholds: {
    'http_req_duration{scenario:steady}': ['p(95)<500'],

    // ---
    // Habit 4: fail fast when the app is plainly broken.
    // abortOnFail stops the run as soon as the threshold is crossed, instead of
    // spending ten more minutes on a dead app. delayAbortEval waits a few seconds
    // first, so two early errors cannot stop a healthy run.
    'http_req_failed{scenario:steady}': [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '5s' }],

    // ---
    // Habit 5: refuse to judge a run that has too few samples.
    // A p95 of 30 requests is close to a random number. If the load generator
    // could not send the planned traffic, the run is invalid, and it should say
    // so loudly rather than report a lucky green.
    'http_reqs{scenario:steady}': ['count>250'],
    dropped_iterations: ['count<10'],
  },
};

// ---
// Habit 6: one stable name per endpoint.
// The `name` tag groups requests in the results. Without it a URL that contains
// an id becomes thousands of separate series, and a threshold on one of them
// has almost no samples behind it.
export default function () {
  const res = http.post(`${BASE_URL}${PIZZA_PATH}`, JSON.stringify({ maxNumberOfToppings: 4 }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
    tags: { name: 'pizza' },
  });
  check(res, { 'pizza is 200': (r) => r.status === 200 });

  if (INJECT_DELAY) {
    http.get(`${BASE_URL}/api/delay/${INJECT_DELAY}`, { tags: { name: 'injected_delay' } });
  }
}
