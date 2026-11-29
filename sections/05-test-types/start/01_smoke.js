// Smoke test: theory then k6
// Run:  k6 run 01_smoke.js ; echo "exit code: $?"
// A smoke test answers one question: do the script and the system work
// at all? Minimal load, short time. Run it before every bigger test and
// after every change to the script.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// ---
// The shape of a smoke test: 1 to 5 VUs for 30 seconds to a few minutes.
// More than one VU on purpose: two users at once already catch shared
// state bugs in the script, such as two VUs fighting over one username.
// Mistake to avoid: skipping the smoke test and finding the typo
// 20 minutes into a one-hour load test.


  // ---
  // A smoke test must be able to FAIL, so give it thresholds. They are
  // strict because there is almost no load: nearly zero errors, every
  // check passing, and a response time any healthy system can meet.
  // These three lines turn "it ran" into "it passed".


// ---
// The user journey. The same journey is used by every test type in this
// section. Only the load shape changes. That is the key idea of the
// section: one script, six shapes.
// Step 1: the user opens the page and the quotes load.


  // ---
  // Step 2: the user asks for a pizza. This is the expensive call: the
  // application picks ingredients and saves the result in its database.


  // ---
  // Check the status AND the content. Under load a broken application can
  // answer 200 with an empty pizza.


// ---
// Reading the result:
//   all thresholds green, exit code 0  -> the script is sound, go bigger
//   anything red                       -> fix it now; a bigger test will
//                                         only repeat the same failure
// The numbers from a smoke test are NOT performance results. Three users
// tell you nothing about three hundred.
