// Second file: the load profile from the log, run by k6
// Reads data/profile.json written by 07_log_to_profile.py.
// The whole day is replayed fast: one hour of the log = HOUR_SECONDS of test.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 07_run_profile.js
//   k6 run -e LOAD=0.25 07_run_profile.js      a quarter of production, for a small machine

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};
const HOUR_SECONDS = Number(__ENV.HOUR_SECONDS || 1);
const LOAD = Number(__ENV.LOAD || 1);

// ---
// open() reads a file in the init stage. The profile is plain JSON,
// so the numbers in the test are the numbers the analysis printed.
// Nobody copies them by hand, and nobody "adjusts" them on the way.
const profile = JSON.parse(open('../data/profile.json'));

// ---
// The unit of arrival is a SESSION: a user who shows up.
// sessions per second at the peak x the share of this kind of user.
// Per minute, because the small shares are fractions per second.
function peakPerMinute(kind) {
  return profile.sessions_per_second_at_peak * profile.scenario_mix[kind] * 60 * LOAD;
}

// ---
// hourly_shape has 24 numbers between 0 and 1: each hour compared to the peak.
// One stage per hour gives the test the shape of the real day:
// the quiet night, the lunch bump, the evening peak.
function dayShape(kind) {
  return profile.hourly_shape.map((share) => ({
    duration: `${HOUR_SECONDS}s`,
    target: Math.round(peakPerMinute(kind) * share),
  }));
}

// ---
// One open-model scenario per kind of user, all following the same day curve.
function scenario(kind) {
  return {
    executor: 'ramping-arrival-rate',
    startRate: Math.round(peakPerMinute(kind) * profile.hourly_shape[0]),
    timeUnit: '1m',
    stages: dayShape(kind),
    preAllocatedVUs: 20,
    maxVUs: 60,
    exec: kind,
  };
}

export const options = {
  scenarios: { browse: scenario('browse'), buy: scenario('buy'), admin: scenario('admin') },
  thresholds: {
    'iterations{scenario:browse}': [],
    'iterations{scenario:buy}': [],
    'iterations{scenario:admin}': [],
    dropped_iterations: ['count==0'],
  },
};

// --- keep
// Helper code. Already in the start file, not typed on camera.
export function setup() {
  const peak = ['browse', 'buy', 'admin'].map((k) => `${k}=${Math.round(peakPerMinute(k))}/min`).join('  ');
  console.log(`peak hour ${profile.peak_hour}:00  sessions at peak: ${peak}`);
}

// The three journeys are the ones from the scenario mix lesson. Think time is left out here
// because the day is replayed at high speed. The pacing lesson puts it back.
export function browse() {
  http.get(`${BASE}/api/quotes`);
  http.get(`${BASE}/api/doughs`, JSON_AUTH);
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({}), JSON_AUTH);
  check(res, { 'browse: got a pizza': (r) => r.status === 200 });
}

export function buy() {
  const pizza = http.post(`${BASE}/api/pizza`, JSON.stringify({}), JSON_AUTH);
  const rating = http.post(`${BASE}/api/ratings`, JSON.stringify({ stars: 5, pizza_id: pizza.json('pizza.id') }), JSON_AUTH);
  check(rating, { 'buy: rating saved': (r) => r.status === 201 });
}

export function admin() {
  http.post(`${BASE}/api/admin/login?user=admin&password=admin`);
  http.get(`${BASE}/api/ratings`, JSON_AUTH);
}
