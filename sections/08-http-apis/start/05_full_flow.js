// The full flow: register, log in, order pizza, rate it
// Run: k6 run 05_full_flow.js
// One user journey, end to end, with correlation at every step:
//   username -> login -> token -> pizza id -> rating id

// --- keep
// Imports and constants.
import http from 'k6/http';
import { check, group, sleep, fail } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// ---
// A small, short load: 5 users for 20 seconds. Thresholds make the run pass or fail.
// The checks threshold matters most here: a flow test is only useful if the steps work.

  // ---
  // Step 1, register. Every iteration is a new customer with a new name.
  // If registration fails there is no point continuing, so stop this iteration.


    // ---
    // Step 2, log in with the same credentials and keep the token.


  // ---
  // Step 3, order a pizza. The response gives the pizza id we need for the rating.


  // ---
  // Step 4, rate it. The pizza id goes INTO the body this time, not the URL.
  // The API answers 201 with the rating, including its own new id.


    // ---
    // Step 5, read it back. A flow test should end by proving the data landed:
    // this user's ratings list now holds exactly one rating, for this pizza.
