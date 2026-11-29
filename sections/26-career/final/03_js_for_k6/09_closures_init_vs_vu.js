// JavaScript for k6: scope, closures, and init code versus VU code.
// Run: k6 run 09_closures_init_vs_vu.js
import http from 'k6/http';
import { SharedArray } from 'k6/data';
import { Counter } from 'k6/metrics';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 3, iterations: 6 };
const BASE_URL = 'http://localhost:3333';

// ---
// Code outside any function is init code. k6 runs it once for EVERY VU
// (and a few extra times to read options). Each VU is its own JavaScript
// runtime with its own copy of these variables.
let requestsSeenByThisVu = 0;
console.log(`init code ran (VU ${__VU})`);

// ---
// So a plain variable is never a counter for the whole test: three VUs
// each count to 2, nobody counts to 6. For a number shared by all VUs use
// a custom metric. k6 adds the values together across VUs for you.
const allRequests = new Counter('all_requests');

// ---
// Data is the same story. A plain array of 50,000 users would be copied
// into every VU. SharedArray builds it once and gives each VU a read-only view.
// The function runs only once, in the first init.
const users = new SharedArray('users', () => {
  console.log('building the user list (once)');
  return [{ name: 'ann' }, { name: 'bo' }, { name: 'cy' }];
});

// ---
// A closure is a function that remembers the variables around it.
// makeCounter returns a function; "count" lives on between calls,
// private to that function. Still per VU, like everything else.
function makeCounter(label) {
  let count = 0;
  return () => {
    count += 1;
    return `${label} #${count}`;
  };
}
const nextOrder = makeCounter(`vu${__VU}-order`);

export default function () {
  // ---
  // VU code: this function body. It runs once per iteration and may make
  // requests. Init code may NOT make requests; open() and SharedArray
  // work only in init. Mixing these up is the classic k6 error message.
  http.get(`${BASE_URL}/api/quotes`);
  requestsSeenByThisVu += 1;
  allRequests.add(1);
  const user = users[(__VU - 1) % users.length];
  console.log(`${nextOrder()} user=${user.name} this VU has made ${requestsSeenByThisVu} request(s)`);
}

// ---
// teardown runs once at the end in its own runtime, so it sees the
// init value 0, not the VUs' counts. The real total is in the summary
// under all_requests.
export function teardown() {
  console.log(`teardown sees requestsSeenByThisVu = ${requestsSeenByThisVu}`);
}
