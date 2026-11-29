// Options from the CLI, env vars and config file; which one wins
// Run these one after another and watch the "effective options" line:
//   k6 run 03_options_precedence.js
//   k6 run --config 03_config.json 03_options_precedence.js
//   K6_VUS=3 k6 run 03_options_precedence.js
//   K6_VUS=3 k6 run --vus 4 03_options_precedence.js

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import exec from 'k6/execution';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// The same option can be set in four places. From weakest to strongest:
//   1. a JSON config file     k6 run --config 03_config.json ...
//   2. the script             export const options = { ... }
//   3. environment variables  K6_VUS=3, K6_DURATION=5s, K6_ITERATIONS=...
//   4. command line flags     --vus 4, --duration 5s, --iterations 8
// The stronger place wins. Here the script asks for 2 VUs for 3 seconds.
export const options = {
  vus: 2,
  duration: '3s',
};

// ---
// k6/execution can show the options AFTER all four places were merged.
// Print them in setup so you see the result before any load is sent.
// In the merged view a plain vus/duration test appears as a scenario
// called "default", so read the numbers from there.
export function setup() {
  const merged = exec.test.options.scenarios.default;
  const agent = exec.test.options.userAgent;
  console.log(`effective options: vus=${merged.vus} duration=${merged.duration} userAgent=${agent}`);
}

// ---
// Environment variables for OPTIONS start with K6_ and k6 reads them itself.
// Your own settings are different: pass them with -e NAME=value and read
// them from __ENV. Trap: K6_VUS changes the test, but -e VUS=3 does nothing
// unless your script reads __ENV.VUS.
const THINK_TIME = Number(__ENV.THINK_TIME || 1);

// ---
// The VU code does not care where the options came from.
export default function () {
  http.get(`${BASE_URL}/api/quotes`);
  sleep(THINK_TIME);
}

// ---
// How teams use the four places:
//   script       sensible defaults, kept in Git with the test
//   config file  one file per environment or per test type
//   env vars     what a CI pipeline sets
//   CLI flags    a quick one-off change on your own machine
// The 03_config.json next to this file asks for 1 VU for 2 seconds and a
// userAgent. It is the weakest place, so the script's 2 VUs and 3 s win.
// The userAgent is not set anywhere else, so that one comes from the file.
// Merging happens option by option, not file by file.
