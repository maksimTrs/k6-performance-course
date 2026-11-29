// Your first test: one request, one run
// Run:  k6 run 08_first_test.js
// Then: k6 run --vus 5 --duration 10s 08_first_test.js

// ---
// A k6 test is a JavaScript file. k6 is not Node.js: it has its own
// JavaScript engine written in Go, so npm packages and Node modules such
// as "fs" do not work here. What you import comes from k6 itself.
// k6/http sends HTTP requests. sleep pauses a virtual user.
import http from 'k6/http';
import { sleep } from 'k6';

// ---
// The address of the application under test. QuickPizza runs on your own
// machine on port 3333. We only ever test applications we own.
const BASE_URL = 'http://localhost:3333';

// ---
// The default function is the test. k6 calls it once for every iteration
// of every virtual user. Everything a user does goes inside it.
// "export default" is required: without it k6 has nothing to run and
// stops with an error.
export default function () {
  // ---
  // One GET request. http.get waits for the reply and returns it.
  // /api/quotes needs no login, which makes it a good first target.
  const res = http.get(`${BASE_URL}/api/quotes`);

  // ---
  // Print what came back, so you can see the request really happened.
  // The status is a number. The duration is in milliseconds.
  console.log(`status ${res.status}, took ${res.timings.duration.toFixed(1)} ms`);

  // ---
  // Wait one second, like a person reading the page.
  // With no options in the file k6 uses 1 virtual user and 1 iteration:
  // the script runs once and stops. The second command at the top gives
  // it 5 users for 10 seconds from the command line. Same file, more load.
  sleep(1);
}
