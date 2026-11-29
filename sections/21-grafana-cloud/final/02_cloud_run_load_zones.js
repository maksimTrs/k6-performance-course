// `k6 cloud run` and load zones
//
// needs-owner-account. `k6 cloud run` uploads this script and Grafana Cloud's
// machines generate the load, from the places you choose.
//
//   k6 cloud load-zone list                                   # which zones your stack may use
//   k6 cloud run -e BASE_URL=https://your-app.example 02_cloud_run_load_zones.js
//
// IMPORTANT: cloud load generators live on the internet. They cannot reach
// localhost or anything behind your firewall. Only run this against a public
// address of an app YOU own. To test a local app, use k6 cloud run --local-execution.
//
// Dry run without an account (same script, your machine, options.cloud is ignored):
//   k6 run -e BASE_URL=http://localhost:3333 02_cloud_run_load_zones.js
// Run for real on 2026-11-21: the free plan refuses two zones (2 > max of 1); -e ONE_ZONE=1 runs from Dublin.

// --- keep
// Imports and the target. Already there, not typed.
import http from 'k6/http';
import { check, sleep } from 'k6';

// ---
// The target comes from `-e BASE_URL=...`, and there is no default on purpose.
// A cloud test with a forgotten default would send real traffic from several
// data centres to whatever address was left in the file.
// Note the `-e` flag: for a cloud run your shell's environment stays on your
// machine. Only values given with -e travel with the script.
const BASE_URL = __ENV.BASE_URL;
if (!BASE_URL) {
  throw new Error('Set the target: k6 cloud run -e BASE_URL=https://your-app.example <script>');
}

// ---
// The load itself is ordinary k6: stages and thresholds work the same in the cloud.
// Keep the first cloud test small. Cloud usage is counted in VU hours:
// maximum VUs multiplied by the test duration.
export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
  },

  // ---
  // Everything cloud-specific sits under `options.cloud`.
  // (The old name `options.ext.loadimpact` no longer works.)
  // name      the test name in the UI; runs with the same name form one history
  // projectID which project the test belongs to; without it, the default project
  cloud: {
    name: 'k6 course - load zones',
    ...(__ENV.K6_PROJECT_ID ? { projectID: Number(__ENV.K6_PROJECT_ID) } : {}),

    // ---
    // Load zones: where the traffic comes from.
    // Each entry has a label you choose, a zone code and a share of the VUs.
    // The shares must add up to 100. Zone codes come from `k6 cloud load-zone list`.
    // Pick zones where your users are; a test from one continent hides the
    // latency that users on another continent really get.
    // Plans limit the number of zones (the free plan allows one): -e ONE_ZONE=1
    // sends all the load from Dublin instead.
    distribution: __ENV.ONE_ZONE ? {
      europe: { loadZone: 'amazon:ie:dublin', percent: 100 },
    } : {
      usEast: { loadZone: 'amazon:us:ashburn', percent: 50 },
      europe: { loadZone: 'amazon:ie:dublin', percent: 50 },
    },
  },
};

// ---
// Every sample from a cloud run carries a `load_zone` tag, so results can be
// split by zone in the UI. A threshold can use it too, for example:
//   'http_req_duration{load_zone:amazon:ie:dublin}': ['p(95)<900']
export default function () {
  const res = http.get(`${BASE_URL}/`, { tags: { name: 'home' } });
  check(res, { 'home is 200': (r) => r.status === 200 });
  sleep(1);
}
