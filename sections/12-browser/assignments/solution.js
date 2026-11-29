// Assignment 12 - solution: a page budget for the SlowShop checkout
// Run:  K6_BROWSER_HEADLESS=true k6 run solution.js
// Needs SlowShop on http://localhost:8081 (apps/slowshop: docker compose up -d)

// --- keep
import { browser } from 'k6/browser';
import exec from 'k6/execution';
import { Counter, Trend } from 'k6/metrics';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';

const BASE_URL = __ENV.SHOP_URL || 'http://localhost:8081';

// ---
// Two custom metrics: the time of the one interaction the vitals do not cover,
// and a counter that turns "a journey threw an error" into a failed threshold.
const placeOrderTime = new Trend('place_order_time', true);
const journeyFailed = new Counter('journey_failed');

// ---
// One threshold per row of the budget table. The tag value must match
// the name we pass to visit() below, letter for letter.
export const options = {
  scenarios: {
    shoppers: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 3),
      duration: __ENV.DURATION || '30s',
      options: { browser: { type: 'chromium' } },
    },
  },
  thresholds: {
    'browser_web_vital_lcp{page:login}': ['p(75)<1000'],
    'browser_web_vital_lcp{page:products}': ['p(75)<1500'],
    'browser_web_vital_ttfb{page:products}': ['p(95)<300'],
    'browser_web_vital_lcp{page:product}': ['p(75)<1500'],
    'browser_web_vital_lcp{page:cart}': ['p(75)<1000'],
    'browser_web_vital_lcp{page:checkout}': ['p(75)<1000'],
    place_order_time: ['p(95)<1500'],
    browser_web_vital_cls: ['p(75)<0.1'],
    browser_web_vital_inp: ['p(75)<200'],
    checks: ['rate==1'],
    journey_failed: ['count==0'],
  },
};

// ---
// Tag first, then navigate. Everything the VU emits until the next call
// carries page:<name>.
async function visit(page, name, path) {
  exec.vu.metrics.tags.page = name;
  await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
}

export default async function () {
  // ---
  // One seeded user per VU, so no two browsers share a cart.
  const email = `user${1000 + exec.vu.idInTest}@example.test`;
  const page = await browser.newPage();

  try {
    // ---
    // Login. The form is pre-filled with user1, so fill() replaces the value.
    // After a good login the shop redirects to the product list.
    await visit(page, 'login', '/login.html');
    await page.locator('#email').fill(email);
    await page.locator('#password').fill('Passw0rd!');
    exec.vu.metrics.tags.page = 'products';
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle' }),
      page.locator('#login-button').click(),
    ]);
    const firstProduct = page.locator('[data-testid="product-card"] a.product-link').first();
    await firstProduct.waitFor({ state: 'visible' });

    // ---
    // Product page: open the first product and add it to the cart.
    exec.vu.metrics.tags.page = 'product';
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle' }),
      firstProduct.click(),
    ]);
    await page.locator('[data-testid="add-to-cart"]').click();
    await page.locator('#add-message').waitFor({ state: 'visible' });

    // ---
    // Cart, then checkout.
    await visit(page, 'cart', '/cart.html');
    check(await page.locator('.cart-row').count(), { 'cart has an item': (n) => n >= 1 });

    await visit(page, 'checkout', '/checkout.html');

    // ---
    // The interaction budget: from the click until the confirmation panel is visible.
    const started = Date.now();
    await page.locator('[data-testid="place-order"]').click();
    await page.locator('[data-testid="confirmation"]').waitFor({ state: 'visible', timeout: 10000 });
    placeOrderTime.add(Date.now() - started);

    check(await page.locator('[data-testid="order-id"]').textContent(), {
      'order has a number': (id) => id.trim().length > 0,
    });
  } catch (error) {
    // ---
    // A failed journey: count it, keep a screenshot, keep the test running.
    journeyFailed.add(1);
    await page.screenshot({ path: `screenshots/checkout_FAILED_vu${exec.vu.idInTest}.png`, fullPage: true });
    console.error(`journey failed for ${email}: ${error}`);
  } finally {
    await page.close();
    delete exec.vu.metrics.tags.page;
  }
}
