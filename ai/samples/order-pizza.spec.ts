// A Playwright test for QuickPizza: the INPUT of the Playwright conversion lesson.
// It is a functional test: one user, pass or fail. The k6 version adds what a
// performance test needs: Web Vitals thresholds, think time, a scenario.
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3333';

test('a logged-in user gets a pizza recommendation and rates it', async ({ page }) => {
  // Rating needs a session: without the login the page answers "Please log in first."
  await page.goto(BASE_URL + '/login');
  await page.getByLabel('Username (hint: default)').fill('default');
  await page.locator('#password').fill(process.env.QP_PASSWORD ?? '12345678');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();

  await page.goto(BASE_URL + '/');
  await expect(page.getByRole('heading', { name: 'Looking to break out of your pizza routine?' })).toBeVisible();
  await page.getByRole('button', { name: 'Pizza, Please!' }).click();
  await expect(page.locator('#recommendations')).toBeVisible();
  await expect(page.locator('#recommendations')).toContainText('Our recommendation:');

  await page.getByRole('button', { name: 'Love it!' }).click();
  await expect(page.locator('#rate-result')).toContainText('Rated!');
});
