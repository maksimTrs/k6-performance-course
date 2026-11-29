// Why a failed check does not fail the test
// Run 1:  k6 run --no-thresholds 06_failed_checks.js ; echo "exit code: $?"
// Run 2:  k6 run 06_failed_checks.js ; echo "exit code: $?"

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A check only RECORDS a result. It does not stop the script and it does
// not change the exit code. k6 was built this way on purpose: in a load
// test a few failures are expected, and you decide how many are too many.
// The rule that decides is a threshold. "checks" is the built-in metric
// holding the share of checks that passed.
// Run 1 uses --no-thresholds, which switches this block off.


// ---
// Make some requests fail on purpose. /api/status/{code} answers with the
// status you ask for. Every fourth iteration asks for a 500.


  // ---
  // This check fails for the 500 replies. The script keeps going.


// ---
// What you see in run 1 (thresholds off):
//   checks_succeeded 80 %, a red cross next to 'status is 200',
//   and the exit code is 0. A CI pipeline would call this test green.
// What you see in run 2 (thresholds on):
//   the line  checks  'rate>0.99'  is marked failed, k6 logs
//   "thresholds on metrics 'checks' have been crossed"
//   and the exit code is 99. Now the pipeline goes red.
// The mistake to avoid: writing many checks, no thresholds, and trusting
// a green build.

// ---
// Print the two numbers that matter, so the point is clear on screen.
