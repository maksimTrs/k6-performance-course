// Locators, waits, async/await
// Run:  K6_BROWSER_HEADLESS=true k6 run 03_locators_waits_async.js
// Flow: log in on /login, go back to the shop, order a pizza, rate it.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { browser } from 'k6/browser';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: 1,
      options: { browser: { type: 'chromium' } },
    },
  },
};

export default async function () {
  const page = await browser.newPage();
  try {
    // ---
    // waitUntil decides when goto returns.
    // 'load' (default) = the load event. 'networkidle' = no request for 500 ms.
    // The login page fetches a CSRF token after load, so we wait for the network to go quiet.


    // ---
    // Three ways to find the same kind of element. Prefer the ones a user would recognise.
    // getByLabel: the text of the <label>. Survives a redesign.
    // CSS id: short, but tied to the markup.
    // getByRole: what a screen reader sees. The most stable of the three.


    // ---
    // Every action returns a promise. Without await the script runs ahead of the browser.
    // Common mistake: forgetting await on click(). The test then "passes" before the click.


    // ---
    // Auto-waiting: a locator action waits until the element is attached, visible and enabled.
    // So waiting for the Logout button IS the wait for the login to finish.


    // ---
    // Clicking a link starts a navigation. Start waiting BEFORE the click,
    // or the navigation can finish before we begin to listen for it.
    // Promise.all runs both and waits for both.


    // ---
    // Wait for a specific API response instead of a fixed pause.
    // waitForResponse takes a URL, a glob or a regular expression.
    // Never use page.waitForTimeout(2000) to "let it load": it is slow and still flaky.


    // ---
    // A locator can match many elements. count() tells how many,
    // first() and nth() pick one. Here: the ingredients of the pizza.


    // ---
    // We are logged in, so rating works. The result text appears after another API call.
