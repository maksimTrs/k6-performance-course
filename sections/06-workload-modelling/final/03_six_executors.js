// Scenarios and the executors
// Old tutorials say "seven executors". k6 v2 removed `externally-controlled`,
// so there are SIX. This file runs all six, one after another, 5 s each.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 03_six_executors.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import exec from 'k6/execution';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Group 1: you say HOW MANY iterations. The test ends when the work is done.
// shared-iterations: 20 iterations in total, shared by 4 VUs. Fast VUs do more.
// per-vu-iterations: every one of the 4 VUs does exactly 5. Good for test data
// where each VU must process its own slice.
const byIterations = {
  shared: { executor: 'shared-iterations', vus: 4, iterations: 20, maxDuration: '5s' },
  per_vu: { executor: 'per-vu-iterations', vus: 4, iterations: 5, maxDuration: '5s', startTime: '5s' },
};

// ---
// Group 2: you say HOW MANY VUs. This is the closed model.
// constant-vus: a fixed crowd for a fixed time.
// ramping-vus: the crowd grows and shrinks in stages. `vus` + `stages` at the
// top of options is only a shortcut for this executor.
const byVus = {
  constant_vus: { executor: 'constant-vus', vus: 4, duration: '5s', startTime: '10s' },
  ramping_vus: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '3s', target: 4 },
      { duration: '2s', target: 0 },
    ],
    gracefulRampDown: '1s',
    startTime: '15s',
  },
};

// ---
// Group 3: you say HOW MANY iterations START per second. This is the open model.
// constant-arrival-rate: a flat rate.
// ramping-arrival-rate: the rate changes in stages.
// The VU numbers here are only a pool of workers, not the load itself.
const byRate = {
  constant_rate: {
    executor: 'constant-arrival-rate',
    rate: 10,
    timeUnit: '1s',
    duration: '5s',
    preAllocatedVUs: 5,
    startTime: '20s',
  },
  ramping_rate: {
    executor: 'ramping-arrival-rate',
    startRate: 2,
    timeUnit: '1s',
    stages: [
      { duration: '3s', target: 12 },
      { duration: '2s', target: 2 },
    ],
    preAllocatedVUs: 5,
    startTime: '25s',
  },
};

// ---
// All six go into one `scenarios` object. startTime puts them in a row.
// The empty thresholds are a trick: they make k6 print the iteration count
// of every scenario as its own line in the summary.
export const options = {
  scenarios: { ...byIterations, ...byVus, ...byRate },
  thresholds: {
    'iterations{scenario:shared}': [],
    'iterations{scenario:per_vu}': [],
    'iterations{scenario:constant_vus}': [],
    'iterations{scenario:ramping_vus}': [],
    'iterations{scenario:constant_rate}': [],
    'iterations{scenario:ramping_rate}': [],
  },
};

// ---
// One function for all scenarios. The execution module tells us which
// scenario is running, so we can see the executors take turns.
// The short sleep stands for the rest of a user journey. Without it the VU
// executors would loop as fast as the server answers, thousands of times.
export default function () {
  http.get(`${BASE}/api/quotes`);
  sleep(0.1);
  if (exec.scenario.iterationInTest === 0) {
    console.log(`first iteration of ${exec.scenario.name} (${exec.scenario.executor})`);
  }
}
