// Soak test: memory leaks and slow degradation
// Run:  k6 run 06_soak.js                      (course size: 4 minutes)
//       k6 run -e HOLD=4h 06_soak.js            (a real soak)
// In a second terminal while it runs:  docker stats quickpizza
// A soak test asks: does the system stay healthy when normal load goes on
// for hours? It finds what short tests cannot: memory leaks, connections
// that are never closed, disks filling with logs, tables that grow.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const headers = {
  'Content-Type': 'application/json',
  Authorization: 'Token abcdef0123456789',
};

// ---
// The load in a soak test is NORMAL load, often a bit below the load test
// level. What changes is the time: 4, 8, 12 hours, sometimes a weekend.
// The hold time comes from an environment variable so the same file
// serves the lesson (3 minutes) and the real thing (hours).
const HOLD = __ENV.HOLD || '3m';

export const options = {
  stages: [
    { duration: '30s', target: 25 },
    { duration: HOLD, target: 25 },
    { duration: '30s', target: 0 },
  ],

  // ---
  // The question in a soak test is "is the END worse than the START?".
  // One p95 for the whole run cannot answer that. So every request gets a
  // tag, phase=early or phase=late, and each phase gets its own threshold.
  // A threshold on a tag is written  metric{tag:value}.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{phase:early}': ['p(95)<500'],
    'http_req_duration{phase:late}': ['p(95)<500'],
  },
};

// ---
// Which half of the test are we in? setup() runs once, before the load,
// and returns the planned length of the test in milliseconds.
// parseDuration turns '3m' or '4h' into milliseconds.
function parseDuration(text) {
  const units = { s: 1000, m: 60000, h: 3600000 };
  let total = 0;
  for (const [, amount, unit] of text.matchAll(/(\d+)([smh])/g)) {
    total += Number(amount) * units[unit];
  }
  return total;
}

export function setup() {
  return { halfway: (parseDuration(HOLD) + 60000) / 2 };
}

// ---
// The journey, with the phase tag on both requests.
// exec.instance.currentTestRunDuration is the time since the test started.
// Tags go in the params object, next to the headers.
export default function (data) {
  const phase = exec.instance.currentTestRunDuration < data.halfway ? 'early' : 'late';
  const tags = { phase };

  const quotes = http.get(`${BASE_URL}/api/quotes`, { tags });
  check(quotes, { 'quotes: status 200': (r) => r.status === 200 });
  sleep(1);

  const body = JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false });
  const pizza = http.post(`${BASE_URL}/api/pizza`, body, { headers, tags });
  check(pizza, { 'pizza: status 200': (r) => r.status === 200 });
  sleep(1);
}

// ---
// What to watch during a soak, outside k6:
//   memory of the application   climbing and never coming down = a leak
//   open connections            to the database and to other services
//   disk space                  logs and temp files
//   response time over time     a slow upward slope
// k6 only sees response times and errors. The cause is in the system's
// own metrics, which is why later sections connect k6 to Grafana.
// Mistake to avoid: a 10 minute test called a soak test. A leak of 5 MB
// per hour is invisible in 10 minutes and fatal in 3 days.
