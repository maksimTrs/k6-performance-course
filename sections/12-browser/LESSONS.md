# Section 12: k6 browser

Targets: QuickPizza UI on `http://localhost:3333` (lessons), SlowShop HTML shop on `http://localhost:8081` (assignment).
All commands are run from `sections/12-browser/final/`. Browser tests need Chrome/Chromium on the machine.
`K6_BROWSER_HEADLESS=true` = no window (servers, CI). `K6_BROWSER_HEADLESS=false` = show the window (recording a
lecture); on a server that needs a display, e.g. `Xvfb :7 -screen 0 1920x1080x24 &` and `DISPLAY=:7`.

| ref | title | class | file | run command | what the viewer sees |
|---|---|---|---|---|---|
| 12.1 | Protocol-level vs browser-level load | code | `01_protocol_vs_browser.js` | `K6_BROWSER_HEADLESS=true k6 run 01_protocol_vs_browser.js` | Two scenarios open the same page. `http_reqs` = 5 (one per iteration), `browser_http_req_failed` counts 100 requests (20 per page load), 14 kB vs 2.9 MB received. Web vitals exist only for the browser scenario. |
| 12.2 | First browser test; the Playwright-style API | code | `02_first_browser_test.js` | `K6_BROWSER_HEADLESS=false k6 run 02_first_browser_test.js` | Chrome opens QuickPizza, clicks "Pizza, Please!", a recommendation appears; 3 checks pass; the summary has BROWSER and WEB_VITALS blocks. |
| 12.3 | Locators, waits, async/await | code | `03_locators_waits_async.js` | `K6_BROWSER_HEADLESS=false k6 run 03_locators_waits_async.js` | Log in on /login (label, CSS and role locators), back to the shop, order, rate. `waitForNavigation`, `waitForResponse`, `count()`. Log line "ingredients on the page: N". |
| 12.4 | Browser options and scenarios | code | `04_browser_options_scenarios.js` | `K6_BROWSER_HEADLESS=true k6 run 04_browser_options_scenarios.js` | Two browser scenarios (desktop 1920 px, iPhone X 375 px) with their own executors; checks prove the viewport. The header lists the `K6_BROWSER_*` environment variables. |
| 12.5 | Checks, screenshots, failures | code | `05_checks_screenshots_failures.js` | `k6 run 05_…js` then `k6 run -e BREAK=1 05_…js` | Happy path: screenshot `screenshots/05_recommendation.png`, exit 0. With `BREAK=1`: click times out after 3 s, `05_FAILED_vu1_iter0.png` is written, `journey_failed` threshold fails, exit code 99. |
| 12.6 | Web Vitals: LCP, CLS, INP (FID is gone) | code | `06_web_vitals.js` | `K6_BROWSER_HEADLESS=true k6 run 06_web_vitals.js` | The five `browser_web_vital_*` metrics with p(75), thresholds on the three Core Web Vitals, a custom `time_to_pizza` trend. |
| 12.7 | Thresholds per page | code | `07_thresholds_per_page.js` | `K6_BROWSER_HEADLESS=true k6 run 07_thresholds_per_page.js` | One LCP budget per page (`{page:home}`, `{page:login}`, `{page:admin}`) through `exec.vu.metrics.tags`; the summary prints one sub-line per page. |
| 12.8 | Hybrid tests: 500 API users plus 5 browsers | code | `08_hybrid_api_plus_browser.js` | `k6 run 08_…js` (20 + 2) and `k6 run -e API_VUS=500 -e BROWSERS=5 08_…js` | Default: all thresholds green. At 500: the pizza API fails 80 % of calls and p95 is 3.5 s, while LCP is still "good" (410 ms). The lesson: web vitals alone do not tell you the feature works. |
| 12.9 | Converting a Playwright test to k6 | code | `09_playwright_to_k6.js` (+ original `09_playwright/pizza.spec.ts`) | `cd 09_playwright && npm install && npx playwright test`, then `k6 run 09_playwright_to_k6.js` | The Playwright test passes (1 test). The k6 version runs the same journey with 2 VUs for 15 s and thresholds. Six numbered changes in the comments. |
| 12.10 | Recording a flow with k6 Studio 2.0 | install | `10_k6_studio.install.md` (+ `10_studio/`) | see the file | Install Studio, record log in / order / rate on QuickPizza, build and validate a browser test, export it, run it with plain k6. |
| 12.11 | Studio rules: correlation, parameters, think time | demo | `11_studio_rules.md` (+ `10_studio/quickpizza-login-order.k6g`, `10_studio/studio_http_generated.js`) | `k6 run 10_studio/studio_http_generated.js` (needs the `quickpizza.test` hosts line from 12.10) | HTTP test generator: allowed hosts, two correlation rules (CSRF token, pizza id), two parameterization rules, think time 1-3 s, load profile, Validate, export. What needs a Grafana Cloud login and what does not. |
| extra | Assignment: checkout page budget | assignment | `../assignments/brief.md`, `../assignments/solution.js` | `K6_BROWSER_HEADLESS=true k6 run solution.js` | SlowShop: login, product, cart, checkout, place order. One LCP budget per page, a `place_order_time` trend, exit 0. |

Lesson count: 9 code, 1 install, 1 demo, 0 theory (12.1 was planned as theory; it has a small runnable demo so the
difference is seen in numbers, not on a slide).

## Things the instructor should know before recording
- Remote imports: the lessons import `check` from `jslib.k6.io/k6-utils/1.5.0` and `expect` from
  `jslib.k6.io/k6-testing/0.5.0`. The first run downloads them (needs internet once).
- `expect()` from k6-testing ABORTS the whole run on failure (exit code 108). `expect.soft()` throws and only fails
  the iteration. `check()` never throws. Lesson 12.5 explains it; lesson 12.9 uses plain `expect` on purpose.
- A threshold on a tag that matches no sample PASSES (it prints `p(75)=0s`). Lesson 12.7 says so; the assignment
  has a self-check for it.
- INP: a page with no interaction reports INP = 0 at page close (lesson 12.1 shows `avg=0s`). Only pages where
  the script clicks give a real INP.
- The first browser run after a reboot took 16 s to start Chrome on the box; later runs start in under a second.
- QuickPizza logs "Faro … must be defined" in the page console. It is harmless; lesson 12.5 shows how the
  script catches page console errors with it.
- `09_playwright/` needs `npm install` (and `npx playwright install chromium` on a fresh machine). On the build
  box Playwright lives in `~/pwnode`; the run log links its `node_modules` instead of installing again.
