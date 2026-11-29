// Protocol-level vs browser-level load
// Run:  K6_BROWSER_HEADLESS=true k6 run 01_protocol_vs_browser.js
// One script, two scenarios that "open the home page" in two very different ways.

// --- keep
// Two modules. k6/http speaks HTTP and nothing else.
// k6/browser drives a real Chromium, the same engine your users have.
import http from 'k6/http';
import { browser } from 'k6/browser';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Two scenarios, one after the other, so their numbers do not mix.
// The protocol scenario is a normal k6 scenario.
// The browser scenario needs options.browser.type, or k6 will not start Chromium.
// Common mistake: forgetting that block and getting "browser not found in registry".
export const options = {
  scenarios: {
    protocol: {
      executor: 'shared-iterations',
      exec: 'protocolLevel',
      vus: 1,
      iterations: 5,
    },
    browser: {
      executor: 'shared-iterations',
      exec: 'browserLevel',
      vus: 1,
      iterations: 5,
      startTime: '3s',
      options: { browser: { type: 'chromium' } },
    },
  },
};

// ---
// Protocol level: ONE request for the HTML document.
// k6 does not parse the HTML, does not download the JS or CSS, does not run any script.
// It is cheap (thousands of VUs per machine) and it measures the server only.
export function protocolLevel() {
  const res = http.get(`${BASE_URL}/`);
  check(res, { 'html is 200': (r) => r.status === 200 });
}

// ---
// Browser level: Chromium loads the document, then every script, stylesheet, image
// and API call the page makes, and renders it. Count the requests in the summary:
// browser_http_req_duration has dozens of samples per iteration, http_reqs has one.
// It is expensive (one Chromium per VU), so we run few of them.
export async function browserLevel() {
  const page = await browser.newPage();
  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  } finally {
    // ---
    // Always close the page in finally.
    // If a step throws and the page stays open, Chromium keeps the tab and its memory
    // for the rest of the test.
    await page.close();
  }
}
