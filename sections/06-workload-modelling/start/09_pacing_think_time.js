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


// ---
// Real think time is not one number. Most pauses are short and a few are long.
// sleep(1) everywhere makes all VUs march in step and hit the server in waves.
// Instead we draw from the measured distribution: pick a random point between
// 0 and 1 and read the matching time from the percentile table.


// ---
// A helper that sleeps and records the pause. Divided by SPEED for the demo only.


// ---
// Pacing: every iteration should take the same total time, here 2 seconds.
// We measure how long the work took and sleep only for what is left.
// Without pacing, a slow server makes each loop longer and the load drops.
// With pacing the closed model holds its rate, as long as work fits in the cycle.


// ---
// 10 VUs with a 2 s cycle should give 10 / 2 = 5 iterations per second.
// The threshold checks that the pacing really held the cycle near 2 s.
// It is built from CYCLE_SECONDS, so it still fits when you change the cycle.


// ---
// One session: look, think, ask for a pizza, think, rate it. Then pace.
