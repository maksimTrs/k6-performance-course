// Pacing and think time from real sessions
// Think time = the pause between two actions of one user.
// Pacing     = the time from the START of one iteration to the START of the next.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 09_pacing_think_time.js
//   k6 run -e THINK_FILE=../data/profile.json 09_pacing_think_time.js   (after the load profile lesson)

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// Think time percentiles, in seconds, measured from sessions in the access log.
// These defaults are the numbers the load profile lesson printed. THINK_FILE loads fresh ones.
const DEFAULT_THINK = { p10: 3, p25: 4, p50: 7, p75: 12, p90: 20, p99: 30 };
const THINK = __ENV.THINK_FILE ? JSON.parse(open(__ENV.THINK_FILE)).think_time_seconds : DEFAULT_THINK;
// The demo runs 20 times faster than real life, so it fits in 30 seconds.
const SPEED = Number(__ENV.SPEED || 20);

// ---
// Two custom trends, so the summary shows what the script really did:
// the think times it drew and the full cycle time of every iteration.
const thinkTrend = new Trend('think_time_ms', true);
const cycleTrend = new Trend('cycle_time_ms', true);

// ---
// Real think time is not one number. Most pauses are short and a few are long.
// sleep(1) everywhere makes all VUs march in step and hit the server in waves.
// Instead we draw from the measured distribution: pick a random point between
// 0 and 1 and read the matching time from the percentile table.
const POINTS = [
  [0.1, THINK.p10],
  [0.25, THINK.p25],
  [0.5, THINK.p50],
  [0.75, THINK.p75],
  [0.9, THINK.p90],
  [0.99, THINK.p99],
];

function thinkTime() {
  const u = Math.random();
  let [prevP, prevT] = [0, 0];
  for (const [p, t] of POINTS) {
    if (u <= p) {
      return prevT + ((u - prevP) / (p - prevP)) * (t - prevT);
    }
    [prevP, prevT] = [p, t];
  }
  return THINK.p99;
}

// ---
// A helper that sleeps and records the pause. Divided by SPEED for the demo only.
function think() {
  const seconds = thinkTime() / SPEED;
  thinkTrend.add(seconds * 1000);
  sleep(seconds);
}

// ---
// Pacing: every iteration should take the same total time, here 2 seconds.
// We measure how long the work took and sleep only for what is left.
// Without pacing, a slow server makes each loop longer and the load drops.
// With pacing the closed model holds its rate, as long as work fits in the cycle.
const CYCLE_SECONDS = Number(__ENV.CYCLE || 2);

function pace(startedAt) {
  const used = (Date.now() - startedAt) / 1000;
  const rest = CYCLE_SECONDS - used;
  if (rest > 0) {
    sleep(rest);
  }
  cycleTrend.add(Date.now() - startedAt);
}

// ---
// 10 VUs with a 2 s cycle should give 10 / 2 = 5 iterations per second.
// The threshold checks that the pacing really held the cycle near 2 s.
// It is built from CYCLE_SECONDS, so it still fits when you change the cycle.
export const options = {
  scenarios: { session: { executor: 'constant-vus', vus: 10, duration: '30s' } },
  thresholds: {
    cycle_time_ms: [`med>${CYCLE_SECONDS * 1000 - 50}`, `p(95)<${CYCLE_SECONDS * 1000 + 500}`],
  },
};

// ---
// One session: look, think, ask for a pizza, think, rate it. Then pace.
export default function () {
  const startedAt = Date.now();
  http.get(`${BASE}/api/quotes`);
  think();
  const pizza = http.post(`${BASE}/api/pizza`, JSON.stringify({}), JSON_AUTH);
  think();
  http.post(`${BASE}/api/ratings`, JSON.stringify({ stars: 4, pizza_id: pizza.json('pizza.id') }), JSON_AUTH);
  pace(startedAt);
}
