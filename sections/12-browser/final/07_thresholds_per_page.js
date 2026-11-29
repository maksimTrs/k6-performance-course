// Thresholds per page
// Run:  K6_BROWSER_HEADLESS=true k6 run 07_thresholds_per_page.js
// One LCP threshold for the whole site hides a slow page behind fast ones.
// We tag every metric with the page it belongs to and set a budget per page.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { browser } from 'k6/browser';
import exec from 'k6/execution';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A threshold on "metric{tag:value}" looks only at samples that carry that tag.
// We will tag samples with page:home, page:login and page:admin.
// Each page gets its own budget: the home page is the landing page, so it is the strictest.
// Common mistake: a typo in the tag value ("hmoe"). The threshold then has no
// samples, k6 prints p(75)=0s and it PASSES. Always read the threshold values once.
export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      vus: 2,
      iterations: 6,
      options: { browser: { type: 'chromium' } },
    },
  },
  thresholds: {
    'browser_web_vital_lcp{page:home}': ['p(75)<1500'],
    'browser_web_vital_lcp{page:login}': ['p(75)<2000'],
    'browser_web_vital_lcp{page:admin}': ['p(75)<2500'],
    'browser_web_vital_cls{page:home}': ['p(75)<0.1'],
    'browser_web_vital_ttfb{page:home}': ['p(95)<300'],
    // The built-in url tag works too, but only for exact URLs:
    [`browser_web_vital_fcp{url:${BASE_URL}/}`]: ['p(75)<1500'],
  },
};

// ---
// exec.vu.metrics.tags holds tags that k6 adds to EVERY metric this VU emits from now on:
// web vitals, browser_http_req_duration, checks, everything.
// This helper sets the tag and then loads the page.
async function visit(page, name, path) {
  exec.vu.metrics.tags.page = name;
  await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
}

export default async function () {
  const page = await browser.newPage();
  try {
    // ---
    // Page 1: home. Everything measured until the next visit() is tagged page:home.
    await visit(page, 'home', '/');
    check(await page.locator('h1').textContent(), {
      'home heading': (t) => t.includes('pizza routine'),
    });

    // ---
    // Page 2: login. Each page load gives one sample per vital, tagged page:login.
    // INP is the exception: with no click on the page there is nothing real to measure.
    await visit(page, 'login', '/login');
    check(await page.locator('h1').textContent(), {
      'login heading': (t) => t.includes('QuickPizza User Login'),
    });

    // ---
    // Page 3: admin.
    await visit(page, 'admin', '/admin');
    check(await page.locator('h1').textContent(), {
      'admin heading': (t) => t.includes('QuickPizza Administration'),
    });
  } finally {
    // ---
    // Remove the tag before closing, so nothing after this iteration is
    // mislabelled as the last page we visited.
    await page.close();
    delete exec.vu.metrics.tags.page;
  }
}
