// Demo: the six test types as six load shapes, in one run
// Run:  k6 run -o opentelemetry --tag testid=shapes 07_test_types_shapes.js
// Six scenarios run one after the other against QuickPizza. Each one has the shape of a
// test type, scaled down so you can see all six in about nine minutes.
// Real tests last minutes to hours; the shape is what matters here.

// --- keep
// Imports and settings. They are already in the start file.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// One user action, shared by every scenario: ask for a quote, then think for half a second.
// Only the number of users, or the arrival rate, changes from one shape to the next.
export function visit() {
  http.get(`${BASE_URL}/api/quotes`);
  sleep(0.5);
}

// ---
// The six shapes. startTime puts them one after the other, so each has its own stretch of time.
export const options = {
  scenarios: {
    // smoke: one user, a few seconds. Does it work at all?
    smoke: { executor: 'constant-vus', vus: 1, duration: '30s', exec: 'visit' },
    // load: ramp up to the normal number of users, hold, ramp down
    load: {
      executor: 'ramping-vus', startTime: '35s', exec: 'visit', startVUs: 0,
      stages: [{ duration: '30s', target: 10 }, { duration: '60s', target: 10 }, { duration: '20s', target: 0 }],
    },
    // stress: keep stepping the users up, beyond normal
    stress: {
      executor: 'ramping-vus', startTime: '150s', exec: 'visit', startVUs: 0,
      stages: [
        { duration: '20s', target: 5 }, { duration: '20s', target: 10 }, { duration: '20s', target: 20 },
        { duration: '20s', target: 40 }, { duration: '20s', target: 0 },
      ],
    },
    // spike: a sudden jump, a short hold, a sudden drop
    spike: {
      executor: 'ramping-vus', startTime: '255s', exec: 'visit', startVUs: 2,
      stages: [{ duration: '10s', target: 2 }, { duration: '6s', target: 40 }, { duration: '30s', target: 40 },
        { duration: '6s', target: 2 }, { duration: '20s', target: 2 }],
    },
    // soak: a steady, ordinary load for a long time (here two minutes stand in for hours)
    soak: { executor: 'constant-vus', startTime: '332s', vus: 8, duration: '120s', exec: 'visit' },
    // breakpoint: the request RATE keeps climbing until something gives
    breakpoint: {
      executor: 'ramping-arrival-rate', startTime: '457s', exec: 'visit', startRate: 2, timeUnit: '1s',
      preAllocatedVUs: 20, maxVUs: 100, stages: [{ duration: '80s', target: 60 }],
    },
  },
};
