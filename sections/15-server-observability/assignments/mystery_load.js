// Section 15 assignment  "Prove where the time goes"
// Run (from sections/15-server-observability/assignments):
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=mystery-1 mystery_load.js
// 90 seconds of normal shop traffic. From second 30 to second 70
// something is wrong on the server. Do NOT read the helper at the bottom
// of this file before you have your answer: finding it by observation is
// the assignment. Read brief.md first.
import { sleep } from 'k6';
import { browse, buy, setFault } from '../final/lib/shop.js';
import { contextHeaders, testId } from '../final/lib/context.js';

export const options = {
  scenarios: {
    browse: { executor: 'constant-vus', exec: 'browseJourney', vus: 10, duration: '90s' },
    buy: { executor: 'constant-arrival-rate', exec: 'buyJourney', rate: 3, timeUnit: '1s', duration: '90s', preAllocatedVUs: 8, maxVUs: 20 },
    mystery: { executor: 'per-vu-iterations', exec: 'mystery', vus: 1, iterations: 1, startTime: '30s', maxDuration: '60s' },
  },
};

export function browseJourney() {
  browse(() => contextHeaders().headers);
  sleep(0.5);
}

export function buyJourney() {
  buy(() => contextHeaders().headers);
}

export function mystery() {
  setFault(secret(), true, { baggage: `testid=${testId()},scenario=mystery` });
  sleep(40);
  setFault(secret(), false, { baggage: `testid=${testId()},scenario=mystery` });
}

export function teardown() {
  setFault(secret(), false);
}

// The name of the fault, written so that you cannot read it at a glance.
function secret() {
  return [116, 104, 114, 101, 97, 100, 95, 115, 116, 97, 114, 118, 101].map((c) => String.fromCharCode(c)).join('');
}
