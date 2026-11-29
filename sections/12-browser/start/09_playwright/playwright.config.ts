// --- keep
// Minimal Playwright config for the original test (converted in ../09_playwright_to_k6.js).
// Chromium only, headless, one worker: the closest match to one k6 browser VU.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3333',
    headless: true,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
