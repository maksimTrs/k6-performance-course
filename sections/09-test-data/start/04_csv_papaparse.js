// CSV files with papaparse
// Run: k6 run 04_csv_papaparse.js
// Data: data/users.csv with a header row: username,password,favourite_stars

// ---
// CSV is what testers actually get: an export from a spreadsheet or a database.
// Splitting lines on commas by hand breaks on the first quoted value that contains a
// comma (look at the last row of users.csv). papaparse is a real CSV parser, on jslib.
import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';

// --- keep
// Other imports and constants.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 5, duration: '10s' };

// ---
// Parse inside a SharedArray, so the file is read and parsed once for all VUs.
// header: true turns each row into an object keyed by the header names.
// skipEmptyLines drops the blank last line every CSV export seems to have.
// dynamicTyping turns "5" into the number 5.


// ---
// The users in the file must exist in the system before the test can log in with them.
// setup() registers them once. 201 = created now, 400 = already there from an earlier
// run. Both are fine, so we tell k6 both are expected.

  // ---
  // Pick a row. The modulo wraps around when there are more VUs than rows:
  // VU 1 gets row 0, VU 2 row 1, and VU 11 would get row 0 again.
  // Whether sharing a user is acceptable is the topic of the next lesson.


  // ---
  // Log in with the row's credentials. A failed login here means the data file and
  // the system disagree, and that is a test-data bug, not a performance problem.


  // ---
  // Use the other columns too. favourite_stars came out as a number thanks to dynamicTyping.
