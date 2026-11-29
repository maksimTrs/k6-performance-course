// Best-practice warnings
//
// needs-owner-account for the warnings themselves: Grafana Cloud inspects every
// run and flags script habits that make results expensive or misleading.
// This script commits the most common one on purpose, and then fixes it.
//
//   k6 cloud run --local-execution -e MODE=bad  06_best_practice_warnings.js   # Insights: "Metric Tags" audit
//   k6 cloud run --local-execution -e MODE=good 06_best_practice_warnings.js   # clean
//
// The cause can be seen without an account, by counting time series:
//   k6 run -e MODE=bad  --out json=bad.json  06_best_practice_warnings.js
//   k6 run -e MODE=good --out json=good.json 06_best_practice_warnings.js
//   ./06_count_urls.sh bad.json good.json
//
// Target: QuickPizza on http://localhost:3333 (local only).
// Grafana Cloud k6, MODE=bad for 60 s: Cloud Insights > Best Practice > "Metric Tags" is Poor.

// --- keep
// Imports and the target. Already there, not typed.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const MODE = __ENV.MODE || 'bad';

export const options = {
  vus: 5,
  duration: __ENV.DURATION || '10s',
  cloud: { name: `k6 course - best practice (${MODE})` },
};

// ---
// The mistake: a URL with a changing part and no name.
// k6 tags every request with its full URL. /api/bytes/1, /api/bytes/2 ... are
// a thousand different URLs to k6, so they become a thousand separate time
// series. The report gets a thousand rows with a few samples each, percentiles
// mean nothing, and the cloud stores (and bills) far more data.


// ---
// Fix 1: give the request a stable `name` tag.
// All thousand URLs are now reported as one row called "bytes".


// ---
// Fix 2: the http.url helper. It is a tagged template: the request goes to the
// real URL, and the name becomes the template with every variable blanked out,
// here "${}/api/bytes/${}". No name to invent, and nothing to forget.


// ---
// The same care applies to everything else that turns into a tag:
// never put ids, timestamps or user names into group names, check names or
// custom tags. Cloud Insights flags it as the "Metric Tags" audit (too many unique tag values).
