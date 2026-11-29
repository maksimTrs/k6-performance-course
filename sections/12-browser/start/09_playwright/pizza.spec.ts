// The Playwright ORIGINAL (the k6 version is ../09_playwright_to_k6.js)
// Run:  cd 09_playwright && npm install && npx playwright test
// A functional test: log in, order a pizza, rate it.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { test, expect } from '@playwright/test';

// ---
// Playwright gives each test a ready "page" fixture and closes it for us.
// baseURL comes from playwright.config.ts, so goto takes a path.

  // ---
  // Step 1: log in.


  // ---
  // Step 2: back to the shop and ask for a pizza.


  // ---
  // Step 3: rate it and assert on the result text.
