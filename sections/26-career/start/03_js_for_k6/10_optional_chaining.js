// JavaScript for k6: optional chaining (?.) and nullish defaults (??).
// Run: k6 run 10_optional_chaining.js
import http from 'k6/http';
import { check } from 'k6';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';

// ---
// Parse a body without throwing: at load, some responses are error pages.
// Returning null gives the caller one simple thing to test.

  // ---
  // A request with no token: QuickPizza answers 401 and the body has no pizza.
  // Under load the same thing happens with 429, 500 and 503.


  // ---
  // ?. stops and gives undefined when the thing on its left is null or undefined.
  // Without it, body.pizza.name throws "cannot read property of undefined"
  // and the iteration dies before your check can report the real problem.


  // ---
  // ?? supplies a default only for null or undefined.
  // || also replaces 0, '' and false, which are often real values:
  // a retry count of 0 or a think time of 0 must stay 0.


  // ---
  // Checks should be written the same way: a check that throws is not a
  // failed check, it is a script exception and is not counted in the rate.


  // ---
  // The same code path with a valid token: every step now has a value.
