// Reading a k6 script line by line: every function we will use
// Run:  k6 run 07_read_a_k6_script.js
// A small but complete load test of QuickPizza. Nothing is typed in this
// lesson: we read it top to bottom and name every piece, then run it.

// --- keep
// IMPORTS. Built-in k6 modules, then one remote helper from jslib.k6.io.
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend } from 'k6/metrics';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.6.0/index.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

// --- keep
// INIT CODE: runs once per virtual user before the test. Settings come
// from environment variables (__ENV) with a local default after ||.
// open() reads a file (only allowed here); SharedArray keeps ONE copy of
// the parsed data for all users. new Trend() makes a metric of our own.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const restrictions = new SharedArray('restrictions', () => JSON.parse(open('./data/restrictions.json')));
const orderTime = new Trend('pizza_order_duration', true);

// --- keep
// OPTIONS: the shape of the load and the pass/fail rules.
// stages: ramp to 3 users, hold, ramp down. thresholds: the test FAILS
// (exit code 99) if any rule is broken. Note the array of strings.
export const options = {
  stages: [
    { duration: '5s', target: 3 },
    { duration: '10s', target: 3 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
    pizza_order_duration: ['p(95)<300'],
    checks: ['rate>0.99'],
  },
};

// --- keep
// SETUP: runs once, before the users start. It logs in and RETURNS data;
// k6 hands that object to every iteration and to teardown.
export function setup() {
  const login = http.post(
    `${BASE_URL}/api/users/token/login`,
    JSON.stringify({ username: 'default', password: '12345678' }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(login, { 'logged in': (r) => r.status === 200 });
  return { token: login.json('token'), startedAt: Date.now() };
}

// --- keep
// THE DEFAULT FUNCTION: one iteration of one virtual user, repeated until
// the stages end. group() names a step; check() records true or false;
// sleep() is the user's think time.
export default function (data) {
  const params = {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${data.token}` },
  };

  group('browse', () => {
    const res = http.get(`${BASE_URL}/api/quotes`);
    check(res, { 'quotes 200': (r) => r.status === 200 });
  });
  sleep(randomIntBetween(1, 2));

  group('order', () => {
    // Each user picks its own restrictions: user 1 -> item 0, user 2 -> item 1 ...
    const wanted = restrictions[(exec.vu.idInTest - 1) % restrictions.length];
    const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(wanted), params);
    orderTime.add(res.timings.duration);
    check(res, {
      'pizza 200': (r) => r.status === 200,
      'pizza has a name': (r) => r.json('pizza.name') !== '',
    });
  });
  sleep(randomIntBetween(1, 2));
}

// --- keep
// TEARDOWN: runs once at the end with the same setup data.
export function teardown(data) {
  console.log(`teardown: the test ran for ${((Date.now() - data.startedAt) / 1000).toFixed(1)} s`);
}

// --- keep
// HANDLESUMMARY: replaces the end-of-test report. Here: the standard text
// report, plus one line of our own built from data.metrics.
export function handleSummary(data) {
  const orders = data.metrics.pizza_order_duration.values;
  return {
    stdout: `${textSummary(data, { indent: ' ', enableColors: true })}\n` +
      `pizza orders: p(95) ${orders['p(95)'].toFixed(1)} ms over ${data.metrics.iterations.values.count} iterations\n`,
  };
}
