// The Playwright ORIGINAL (the k6 version is ../09_playwright_to_k6.js)
// Run:  cd 09_playwright && npm install && npx playwright test
// A functional test: log in, order a pizza, rate it.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { test, expect } from '@playwright/test';

// ---
// Playwright gives each test a ready "page" fixture and closes it for us.
// baseURL comes from playwright.config.ts, so goto takes a path.
test('logged-in user orders and rates a pizza', async ({ page }) => {
  // ---
  // Step 1: log in.
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Username (hint: default)').fill('default');
  await page.getByLabel('Password (hint: 12345678)').fill('12345678');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();

  // ---
  // Step 2: back to the shop and ask for a pizza.
  await page.getByRole('link', { name: 'Back to main page' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('pizza routine');
  await page.getByRole('button', { name: 'Pizza, Please!' }).click();
  await expect(page.locator('#recommendations')).toBeVisible();

  // ---
  // Step 3: rate it and assert on the result text.
  await page.getByRole('button', { name: 'Love it!' }).click();
  await expect(page.locator('#rate-result')).toHaveText('Rated!');
});
