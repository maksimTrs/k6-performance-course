// Capstone: scripts and data
// This file is a module: it exports setup() and the three journeys. The gate file is the entry point.
// Try the journeys alone (2 browse, 1 buy, 1 report iteration):
//   k6 run -e PROFILE=smoke 04_thresholds_gate.js

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check, group } from 'k6';
import exec from 'k6/execution';

export const BASE = __ENV.BASE_URL || 'http://localhost:8081';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const USERS = Number(__ENV.USERS || 200);
const FIRST_USER = Number(__ENV.FIRST_USER || 10000);
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// One place that sends a request with its name tag and a short timeout.
function get(path, name, headers) {
  return http.get(`${BASE}${path}`, { headers, tags: { name }, timeout: '10s' });
}

// ---
// Test data. 200 of the seeded accounts log in ONCE, before the measured
// part. The tokens travel to the VUs through the return value of setup().
// Why not log in inside the journey? The brief measures buying, and a
// password hash per iteration would make login the bottleneck we "find".


// ---
// Journey 1: browse. Three requests, like a real visit: a list page, one
// product from THAT page (not a random id: correlation), its recommendations.


// ---
// Journey 2: buy. Each iteration takes the next token, so two iterations
// that run at the same moment are never the same user with the same cart.
// scenario.iterationInTest is unique across all VUs of the scenario.

    // ---
    // The two writes. We check the order id that comes back: a 201 with an
    // empty body would pass a status check and sell nothing.

    // ---
    // "My orders" after the purchase, as the shop's confirmation page does.


// ---
// Journey 3: the staff dashboard. Always the same report (days=30): that is
// what the brief says, and it decides whether the cache helps.
