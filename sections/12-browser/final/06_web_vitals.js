// Web Vitals: LCP, CLS, INP (FID is gone)
// Run:  K6_BROWSER_HEADLESS=true k6 run 06_web_vitals.js
// k6 measures five web vitals in every browser test, with no code:
//   browser_web_vital_ttfb  Time To First Byte          server + network   good <= 800 ms
//   browser_web_vital_fcp   First Contentful Paint      first pixel        good <= 1.8 s
//   browser_web_vital_lcp   Largest Contentful Paint    main content shown good <= 2.5 s   CORE
//   browser_web_vital_cls   Cumulative Layout Shift     things jumping     good <= 0.1     CORE
//   browser_web_vital_inp   Interaction to Next Paint   click -> repaint   good <= 200 ms  CORE
// FID (First Input Delay) was replaced by INP in 2024 and removed from k6 in v2.0.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { browser } from 'k6/browser';
import { Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Web vitals come one sample per page load, so we need several iterations
// before a p(75) means anything. Google judges a page on the 75th percentile.
// summaryTrendStats adds p(75) to the end-of-test summary.
export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      vus: 2,
      iterations: 10,
      options: { browser: { type: 'chromium' } },
    },
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(75)', 'p(95)', 'max'],
  // ---
  // Thresholds on the three Core Web Vitals, using Google's "good" limits.
  // CLS has no unit: 0.1 is a score, not milliseconds.
  thresholds: {
    browser_web_vital_lcp: ['p(75)<2500'],
    browser_web_vital_cls: ['p(75)<0.1'],
    browser_web_vital_inp: ['p(75)<200'],
  },
};

// ---
// A custom Trend for one user-visible moment the vitals do not cover:
// "from the click until the pizza is on screen". The second argument (true)
// tells k6 the values are times, so the summary prints them in ms.
const timeToPizza = new Trend('time_to_pizza', true);

export default async function () {
  const page = await browser.newPage();
  try {
    // ---
    // TTFB, FCP and LCP are measured during the page load.
    // Nothing to call: the browser reports them and k6 records them.
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });

    // ---
    // INP needs an interaction. A test that only calls goto reports INP = 0
    // (01_protocol_vs_browser.js shows avg=0s). Zero looks perfect and means "nobody clicked".
    // So we click, and we wait for the result to paint.
    const started = Date.now();
    await page.getByRole('button', { name: 'Pizza, Please!' }).click();
    await page.locator('#recommendations').waitFor({ state: 'visible' });
    timeToPizza.add(Date.now() - started);

    // ---
    // A second interaction gives INP a second sample for this page.
    await page.getByRole('button', { name: 'No thanks' }).click();
    await page.locator('#rate-result').waitFor({ state: 'visible' });
  } finally {
    // ---
    // CLS and INP keep changing while the page lives. The browser reports the
    // final value when the page is hidden or closed, so page.close() is what
    // delivers them to k6. One more reason never to skip it.
    await page.close();
  }
}
