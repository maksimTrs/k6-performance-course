// Browser smoke test for the HTML shop: list -> product -> log in -> add to cart -> checkout.
// Proves the front end is usable from the k6 browser module. Not a lesson file.
//   k6 run perf/browser_smoke.js
import { browser } from 'k6/browser';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:8081';

export const options = {
  scenarios: {
    ui: { executor: 'shared-iterations', vus: 1, iterations: 1, options: { browser: { type: 'chromium' } } },
  },
  thresholds: { checks: ['rate==1.0'] },
};

export default async function () {
  const page = await browser.newPage();
  try {
    await page.goto(`${BASE}/login.html`);
    await page.locator('#email').fill('user3@example.test');
    await page.locator('#password').fill('Passw0rd!');
    await Promise.all([page.waitForNavigation(), page.locator('#login-button').click()]);

    await page.locator('[data-testid="product-card"]').first().waitFor();
    const cards = await page.locator('[data-testid="product-card"]').count();
    check(cards, { 'product list shows 12 cards': (n) => n === 12 });

    await Promise.all([page.waitForNavigation(), page.locator('.product-link').first().click()]);
    await page.locator('#add-to-cart').click();
    await page.locator('#add-message').waitFor();
    check(await page.locator('#add-message').textContent(), { 'item added': (t) => t === 'Added to cart' });

    await page.goto(`${BASE}/cart.html`);
    await page.locator('.cart-row').first().waitFor();
    check(await page.locator('.cart-row').count(), { 'cart has one row': (n) => n === 1 });

    await page.goto(`${BASE}/checkout.html`);
    await page.locator('#place-order').click();
    await page.locator('#order-id').waitFor();
    const orderId = await page.locator('#order-id').textContent();
    check(orderId, { 'order number is shown': (t) => Number(t) > 0 });
  } finally {
    await page.close();
  }
}
