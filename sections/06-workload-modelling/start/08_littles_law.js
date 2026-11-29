// Little's law: checking your numbers on paper
//   N = X x (R + Z)
//   N = users in the system (VUs)       X = throughput (iterations per second)
//   R = response time (seconds)         Z = think time (seconds)
// Target: QuickPizza, GET /api/delay/0.2 (answers in 200 ms).
//
//   k6 run 08_littles_law.js
//   k6 run -e VUS=20 -e THINK=1.8 08_littles_law.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// The plan, on paper first. 10 users. The response takes 0.2 s, the user
// thinks for 0.8 s. So one loop is 1 s and each user makes 1 loop per second.
// Little's law says X = N / (R + Z) = 10 / 1.0 = 10 iterations per second.
// Write the expected number down BEFORE the run. Then let k6 confirm it.


// ---
// A closed model with a fixed number of VUs, because N in the formula is
// exactly that: the number of users inside the system.


// ---
// One request, then think time. R comes from the request, Z from the sleep.


// ---
// handleSummary receives every metric at the end of the test.
// We take the measured X and R and put them into the formula.
// If the formula does not give back our VU count, something is off:
// a hidden sleep, errors that return fast, or a load generator that cannot keep up.


  // ---
  // The same formula, turned around, answers the planning question:
  // "we need 50 iterations per second, how many VUs is that?"  N = X x (R + Z)
