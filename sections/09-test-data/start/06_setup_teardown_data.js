// Creating test data in setup, cleaning in teardown
// Run: k6 run 06_setup_teardown_data.js
// Flags worth knowing: --no-setup and --no-teardown skip those stages.

// --- keep
// Imports and constants.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const USER_COUNT = 5;

export const options = {
  vus: 5,
  duration: '10s',
  // ---
  // setup has its own time limit, 60 seconds by default. Creating data can be slow,
  // so raise it on purpose instead of meeting the limit halfway through a big seed.


// ---
// setup() runs ONCE, before any VU starts, and its requests are tagged group ::setup.
// Create what the test needs here: one user per VU, already logged in.
// Whatever it returns is handed to every VU and to teardown.


  // ---
  // If setup cannot prepare the data, the test must not start. Throwing here aborts
  // the run before any load, which is far better than 10 minutes of 401 errors.
  // Note: when setup throws, teardown does NOT run.

  // ---
  // The data arrives as the first argument. It was turned into JSON and back, so it
  // holds plain values only: no functions, no class instances. Every VU gets its own
  // COPY: changing it here changes nothing for other VUs or for teardown.


  // ---
  // The measured part. Only these requests carry the tag stage:test, so the threshold
  // above judges the test itself and not the setup and teardown calls.


// ---
// teardown() runs ONCE after the last VU finishes, also when thresholds failed.
// It gets the same data setup returned. Clean up what the test created, so the next
// run starts from the same state and the database does not grow forever.


  // ---
  // Say what was cleaned. A silent teardown hides the day it stops working.
  // Limits to remember: teardown does not run if k6 is killed hard or setup threw,
  // so never rely on it as the only cleanup of a shared environment.
