// First browser test; the Playwright-style API
// Run headless:  K6_BROWSER_HEADLESS=true k6 run 02_first_browser_test.js
// Run headed:    K6_BROWSER_HEADLESS=false k6 run 02_first_browser_test.js

// --- keep
// The browser module is part of k6 since v0.52. No extension build, no flag.
// check comes from the k6-utils jslib because this version understands async values.
import { browser } from 'k6/browser';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A browser test must be a scenario with options.browser.type = 'chromium'.
// Chromium is the only supported type. One VU, one iteration: a smoke test.


// ---
// The function is async, because every browser call returns a promise.
// browser.newPage() opens a fresh context (clean cookies) with one tab.
// Common mistake: a plain "function" here. Then await is a syntax error.

    // ---
    // goto loads the URL and waits for the "load" event.
    // It returns the response of the main document, so we can check the status.


    // ---
    // A locator describes HOW to find an element. Nothing is searched yet.
    // textContent() does the search, waits for the element, and returns its text.


    // ---
    // Click like a user: find the button by its role and its visible name.
    // This is the same getByRole you know from Playwright.


    // ---
    // The recommendation arrives from an API call, so the element does not exist yet.
    // waitFor blocks until it is visible. No sleep, no guessing.

    // ---
    // Close the page even when a step above threw an error.
