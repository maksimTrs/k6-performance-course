// Checks, screenshots, failures
// Run (passes):  K6_BROWSER_HEADLESS=true k6 run 05_checks_screenshots_failures.js
// Run (breaks):  K6_BROWSER_HEADLESS=true k6 run -e BREAK=1 05_checks_screenshots_failures.js
// Screenshots land in ./screenshots/

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { browser } from 'k6/browser';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';
import { expect } from 'https://jslib.k6.io/k6-testing/0.5.0/index.js';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
// With -e BREAK=1 we look for a button that does not exist, to see a failure.
const BUTTON = __ENV.BREAK ? 'Burger, Please!' : 'Pizza, Please!';

// ---
// A custom counter for failed journeys, and two thresholds.
// "checks" fails the run when a check fails. "journey_failed" fails it when a step threw.
// Without thresholds a broken browser test still exits with code 0.
const journeyFailed = new Counter('journey_failed');

export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: 2,
      options: { browser: { type: 'chromium' } },
    },
  },
  thresholds: {
    checks: ['rate==1'],
    journey_failed: ['count==0'],
  },
};

export default async function () {
  const page = await browser.newPage();

  // ---
  // Listen to the page while it runs. Console errors and failed requests are
  // the first two things you want in the log when a journey breaks.
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.warn(`page console error: ${msg.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 500) console.error(`server error ${res.status()} ${res.url()}`);
  });

  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });

    // ---
    // check(): records pass/fail as a metric and keeps going. Good for load tests,
    // where one bad iteration must not stop the other VUs.
    check(await page.title(), { 'title is QuickPizza': (t) => t === 'QuickPizza' });

    // ---
    // A short timeout on the click. The default is 30 seconds:
    // a missing button would block this VU for half a minute per iteration.
    await page.getByRole('button', { name: BUTTON }).click({ timeout: 3000 });

    // ---
    // expect(): a Playwright-style assertion from the k6-testing library.
    // It retries until the condition holds or the timeout passes.
    // Plain expect() then ABORTS THE WHOLE TEST (exit code 108): right for a smoke test,
    // wrong for a load test. expect.soft() only throws, so this iteration fails
    // and the other VUs keep running. We use soft, and catch it below.
    await expect.soft(page.locator('#recommendations')).toBeVisible();
    await expect.soft(page.locator('#pizza-name')).toContainText('Our recommendation');

    // ---
    // A screenshot of the happy path. path is relative to where you run k6.
    // fullPage captures below the fold as well.
    await page.screenshot({ path: 'screenshots/05_recommendation.png', fullPage: true });
  } catch (error) {
    // ---
    // The failure path: count it, take a screenshot named after the VU and the iteration,
    // and log the reason. Do not re-throw: the finally block still has to close the page.
    journeyFailed.add(1);
    const name = `screenshots/05_FAILED_vu${exec.vu.idInTest}_iter${exec.scenario.iterationInTest}.png`;
    await page.screenshot({ path: name, fullPage: true });
    console.error(`journey failed: ${error} (screenshot: ${name})`);
  } finally {
    await page.close();
  }
}
