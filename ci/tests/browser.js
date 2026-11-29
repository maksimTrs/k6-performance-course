// Browser smoke test for a pipeline: one real Chrome, one visit, Web Vitals as the gate.
//
//   K6_BROWSER_HEADLESS=true k6 run ci/tests/browser.js
//
// In a CI container Chrome needs two things: headless mode and no sandbox
// (containers run as root and have no user namespace for the sandbox):
//   K6_BROWSER_ARGS=no-sandbox

import { browser } from 'k6/browser';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';
import { buildReport } from './lib/report.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const SHOT_DIR = __ENV.RESULTS_DIR || 'results';

export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: Number(__ENV.ITERATIONS || 3),
      options: { browser: { type: 'chromium' } },
    },
  },
  thresholds: {
    checks: ['rate==1'],
    // Web Vitals. "Good" limits from web.dev: LCP 2.5 s, CLS 0.1.
    browser_web_vital_lcp: ['p(75)<2500'],
    browser_web_vital_cls: ['p(75)<0.1'],
  },
};

export default async function () {
  const page = await browser.newPage();
  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    await check(page, {
      'page title is QuickPizza': async (p) => (await p.title()) === 'QuickPizza',
    });

    await page.locator('//button[. = "Pizza, Please!"]').click();
    await page.locator('#recommendations').waitFor({ state: 'visible', timeout: 10000 });

    await check(page.locator('#recommendations'), {
      'a pizza was recommended': async (el) => (await el.textContent()).length > 0,
    });
  } catch (err) {
    // Keep the evidence. A CI browser failure with no picture is very hard to debug.
    await page.screenshot({ path: `${SHOT_DIR}/browser-failure.png` });
    throw err;
  } finally {
    await page.close();
  }
}

export function handleSummary(data) {
  return buildReport(data, { name: 'browser' });
}
