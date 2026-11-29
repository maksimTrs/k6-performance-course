// Scenarios and the executors
// Old tutorials say "seven executors". k6 v2 removed `externally-controlled`,
// so there are SIX. This file runs all six, one after another, 5 s each.
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 03_six_executors.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import exec from 'k6/execution';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Group 1: you say HOW MANY iterations. The test ends when the work is done.
// shared-iterations: 20 iterations in total, shared by 4 VUs. Fast VUs do more.
// per-vu-iterations: every one of the 4 VUs does exactly 5. Good for test data
// where each VU must process its own slice.


// ---
// Group 2: you say HOW MANY VUs. This is the closed model.
// constant-vus: a fixed crowd for a fixed time.
// ramping-vus: the crowd grows and shrinks in stages. `vus` + `stages` at the
// top of options is only a shortcut for this executor.


// ---
// Group 3: you say HOW MANY iterations START per second. This is the open model.
// constant-arrival-rate: a flat rate.
// ramping-arrival-rate: the rate changes in stages.
// The VU numbers here are only a pool of workers, not the load itself.


// ---
// All six go into one `scenarios` object. startTime puts them in a row.
// The empty thresholds are a trick: they make k6 print the iteration count
// of every scenario as its own line in the summary.


// ---
// One function for all scenarios. The execution module tells us which
// scenario is running, so we can see the executors take turns.
// The short sleep stands for the rest of a user journey. Without it the VU
// executors would loop as fast as the server answers, thousands of times.
