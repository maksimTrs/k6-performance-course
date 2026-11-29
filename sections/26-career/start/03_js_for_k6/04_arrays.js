// JavaScript for k6: arrays and map, filter, reduce, find.
// Run: k6 run 04_arrays.js
import http from 'k6/http';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

export default function () {
  // ---
  // Most API responses are a list inside an object. res.json('doughs')
  // goes straight to that list. Check it is an array before you use it.


  // ---
  // map: same length, each item changed. Here: keep only the names.
  // filter: fewer items, the ones where the test returns true.


  // ---
  // find returns the first match or undefined. It does not throw.
  // The trap: using the result without checking it, then reading
  // a property of undefined and crashing the iteration.


  // ---
  // reduce folds a list into one value: start at 0, add each item.
  // some / every answer yes-or-no questions about the whole list.


  // ---
  // Picking one item per iteration is the most common array job in a test.
  // Random pick for variety; modulo pick when each VU needs a fixed, repeatable item.
  // __VU and __ITER are numbers k6 gives every iteration.


  // ---
  // sort changes the array in place. Copy first with [...list] so the
  // original order is still there for the next step.
