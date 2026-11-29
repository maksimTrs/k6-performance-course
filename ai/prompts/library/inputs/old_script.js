// An old tutorial script, copied from a 2023 blog post.
import { chromium } from 'k6/experimental/browser';
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  ext: { loadimpact: { projectID: 123456, name: 'shop test' } },
  scenarios: {
    api: { executor: 'externally-controlled', vus: 10, maxVUs: 50, duration: '10m' },
    ui: { executor: 'constant-vus', vus: 1, duration: '10m', exec: 'ui' },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    browser_web_vital_fid: ['p(75)<100'],
  },
};

export default function () {
  const res = http.get('http://localhost:3333/api/quotes');
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}

export async function ui() {
  const browser = chromium.launch({ headless: true });
  const page = browser.newPage();
  await page.goto('http://localhost:3333/');
  page.close();
  browser.close();
}
// Run with: k6 login cloud && k6 cloud old_script.js
