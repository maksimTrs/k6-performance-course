// Converting a Playwright test to k6
// Original:  09_playwright/pizza.spec.ts   (run: cd 09_playwright && npx playwright test)
// This file: K6_BROWSER_HEADLESS=true k6 run 09_playwright_to_k6.js
// Most lines copy over unchanged. This lesson is about the six changes.

// --- keep
// Change 1: the imports. No @playwright/test.
// "browser" comes from k6, "expect" from the k6-testing jslib (same matcher names).
import { browser } from 'k6/browser';
import { expect } from 'https://jslib.k6.io/k6-testing/0.5.0/index.js';

// Change 2: there is no playwright.config.ts. baseURL becomes a constant.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Change 3: the config lives in "options". workers -> vus, projects -> scenarios.
// Here is the reason to convert at all: the same journey can now run as
// 5 users for 20 seconds, with thresholds, next to protocol-level load.


// ---
// Change 4: no test() wrapper and no fixtures.
// The default function is the test. We create the page ourselves...

    // ---
    // Step 1: log in. goto needs the full URL (no baseURL in k6).
    // The four lines after it are byte-for-byte the Playwright lines.


    // ---
    // Step 2: back to the shop. Change 5: getByRole('heading', { level: 1 })
    // is replaced by a CSS locator. k6 implements the common part of the
    // Playwright API, not all of it, so check the k6 docs for the odd option.


    // ---
    // Step 3: rate it. Unchanged. One difference you cannot see in the code:
    // a failed expect() aborts the WHOLE k6 run with exit code 108, not just this test.
    // Good for a pipeline gate. For a long load test switch to expect.soft().

    // ---
    // Change 6: ...and we close the page ourselves, in finally.
    // Playwright's fixture did this for us. In k6 a forgotten close leaks a tab per iteration.
