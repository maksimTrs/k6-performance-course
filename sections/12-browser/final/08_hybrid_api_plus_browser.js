// Hybrid tests: API load plus a few browsers
// Run (small, default):  K6_BROWSER_HEADLESS=true k6 run 08_hybrid_api_plus_browser.js
// Run (heavy):           K6_BROWSER_HEADLESS=true k6 run -e API_VUS=500 -e BROWSERS=5 08_hybrid_api_plus_browser.js
// The idea: cheap protocol VUs create the load, a few real browsers measure
// what a user would SEE while the system is under that load.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { browser } from 'k6/browser';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const API_VUS = Number(__ENV.API_VUS || 20);
const BROWSERS = Number(__ENV.BROWSERS || 2);
const DURATION = __ENV.DURATION || '30s';

// ---
// Scenario 1: the load. Protocol VUs ramp up, hold, ramp down.
// Scenario 2: the observers. A constant handful of browsers for the same period.
// 500 real browsers need a fleet of machines. 500 protocol VUs fit on one laptop.
export const options = {
  scenarios: {
    api_load: {
      executor: 'ramping-vus',
      exec: 'apiUser',
      startVUs: 0,
      stages: [
        { duration: '5s', target: API_VUS },
        { duration: DURATION, target: API_VUS },
        { duration: '5s', target: 0 },
      ],
    },
    browser_users: {
      executor: 'constant-vus',
      exec: 'browserUser',
      vus: BROWSERS,
      duration: DURATION,
      startTime: '5s',
      options: { browser: { type: 'chromium' } },
    },
  },
  // ---
  // Two kinds of threshold in one test.
  // Back end: http_req_* comes from the protocol VUs only.
  // Front end: browser_* comes from the browsers only. The metric names never mix.
  thresholds: {
    'http_req_failed{scenario:api_load}': ['rate<0.01'],
    'http_req_duration{scenario:api_load}': ['p(95)<500'],
    browser_web_vital_lcp: ['p(75)<2500'],
    browser_web_vital_inp: ['p(75)<200'],
    checks: ['rate>0.99'],
  },
};

// ---
// The API user asks for a pizza recommendation, the same call the button makes.
// QuickPizza accepts any 16-character token in the Authorization header.
export function apiUser() {
  const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify({ maxCaloriesPerSlice: 1000 }), {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'token abcdef0123456789',
    },
  });
  check(res, { 'api: pizza is 200': (r) => r.status === 200 });
  sleep(1);
}

// ---
// The browser user does the same thing through the UI.
// Its web vitals now describe the page WHILE the API is busy.
export async function browserUser() {
  const page = await browser.newPage();
  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Pizza, Please!' }).click();
    const recommendation = page.locator('#recommendations');
    await recommendation.waitFor({ state: 'visible' });
    check(await recommendation.textContent(), {
      'ui: pizza is shown': (t) => t.includes('Our recommendation'),
    });
  } finally {
    await page.close();
  }
  // ---
  // Think time between journeys. Without it each browser loops as fast as it can
  // and the browsers themselves become the load. sleep() is fine outside the page calls.
  sleep(2);
}
