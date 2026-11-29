// Playwright test to k6 browser test: the golden answer.
// Input: ai/samples/order-pizza.spec.ts. The k6 MCP server ships a prompt for
// this, convert_playwright_script; its full text is in ai/reference/k6-mcp/.
//   K6_BROWSER_HEADLESS=true k6 run sections/23-ai-write-tests/final/07_playwright_to_k6_browser.js
import { browser } from 'k6/browser';
import { sleep } from 'k6';
import { expect } from 'https://jslib.k6.io/k6-testing/0.6.1/index.js';

// --- keep
// Same two inputs the Playwright test read from process.env. k6 has __ENV instead.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const PASSWORD = __ENV.QP_PASSWORD || '12345678';

// ---
// Playwright has a config file and workers. k6 has a scenario.
// A browser scenario MUST say options.browser.type, or k6 starts no browser.
// One VU, two iterations: a browser VU costs a whole Chrome, so keep the number small.
export const options = {
  scenarios: {
    ui: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 2,
      options: { browser: { type: 'chromium' } },
    },
  },
  // ---
  // This is what Playwright does not give you: budgets on Web Vitals.
  // LCP is in milliseconds, CLS has no unit, INP is in milliseconds. FID no longer exists.
  thresholds: {
    browser_web_vital_lcp: ['p(75)<2500'],
    browser_web_vital_cls: ['p(75)<0.1'],
    browser_web_vital_inp: ['p(75)<200'],
  },
};

// ---
// Playwright hands you `page` as a fixture and closes it for you.
// In k6 you open the page yourself and you MUST close it in finally,
// or a failed assertion leaves a Chrome tab open for the rest of the run.
export default async function () {
  const page = await browser.newPage();
  try {
    // ---
    // The two Playwright tests become one journey: log in, then order and rate.
    // Locators are the same API (getByRole, getByLabel, locator). Every call is awaited.
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.getByLabel('Username (hint: default)').fill('default');
    await page.locator('#password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();
    sleep(1);

    // ---
    // expect() comes from the k6-testing library and retries like Playwright's expect.
    // A failed expect aborts the whole run with exit code 108, so CI goes red.
    // It does NOT count as a k6 check: a threshold on `checks` would have no data here.
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Looking to break out of your pizza routine?' })).toBeVisible();
    await page.getByRole('button', { name: 'Pizza, Please!' }).click();
    await expect(page.locator('#recommendations')).toBeVisible();
    await expect(page.locator('#recommendations')).toContainText('Our recommendation:');
    sleep(2); // think time: a person reads the pizza before rating it

    // ---
    // The click is what produces an INP sample. Without a real interaction
    // the INP threshold above would have no data and would pass silently.
    await page.getByRole('button', { name: 'Love it!' }).click();
    await expect(page.locator('#rate-result')).toContainText('Rated!');
  } finally {
    await page.close();
  }
}
