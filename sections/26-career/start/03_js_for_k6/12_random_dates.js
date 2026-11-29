// JavaScript for k6: random values, think time, dates and unique ids.
// Run: k6 run 12_random_dates.js
import { sleep } from 'k6';
import exec from 'k6/execution';
import {
  randomIntBetween, randomItem, randomString, uuidv4,
} from 'https://jslib.k6.io/k6-utils/1.6.0/index.js';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 2, iterations: 4 };

// ---
// Math.random() gives a decimal from 0 up to (not including) 1.
// Everything else is built on it. Write the two helpers once and you
// understand what the library versions below do.

  // ---
  // Think time: real users do not all pause exactly 1.000 s.
  // A fixed sleep makes every VU fire in step and creates waves of load.
  // A random pause in a range spreads them out.


  // ---
  // The jslib helpers do the same jobs with less typing.


  // ---
  // Random is not unique. Two VUs can draw the same value, and a
  // "create user" call then fails with a duplicate at the worst moment.
  // For unique values combine numbers k6 guarantees: iterationInTest
  // is unique across the whole test, and Date.now() separates reruns.


  // ---
  // Dates: Date.now() is milliseconds since 1970, good for measuring a step.
  // toISOString() is the format most APIs expect. Do date maths in
  // milliseconds: one day is 24 * 60 * 60 * 1000.


  // ---
  // Weighted choice: 70 % browse, 20 % search, 10 % buy.
  // Draw one number and walk the list until the weights add up to it.
  // For whole user journeys prefer one scenario per journey with its own rate.
