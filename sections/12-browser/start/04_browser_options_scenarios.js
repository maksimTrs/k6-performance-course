// Browser options and scenarios
// Run:  K6_BROWSER_HEADLESS=true k6 run 04_browser_options_scenarios.js
// Browser options that are NOT in the script (they are environment variables):
//   K6_BROWSER_HEADLESS=false          show the window
//   K6_BROWSER_ARGS='no-sandbox'       extra Chromium flags, comma separated, no leading --
//   K6_BROWSER_EXECUTABLE_PATH=/path   use this Chrome instead of the one k6 finds
//   K6_BROWSER_TIMEOUT=60s             default timeout for browser actions (30s)
//   K6_BROWSER_DEBUG=true              log every Chrome DevTools message

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import { browser, devices } from 'k6/browser';
import { check } from 'https://jslib.k6.io/k6-utils/1.5.0/index.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Two browser scenarios in one test: desktop shoppers and phone shoppers.
// Each scenario has its own executor, VU count and exec function.
// constant-vus keeps the browsers looping for the whole duration.
// Every browser VU is a whole Chrome process tree. Watch CPU and memory of the
// load generator: when it is saturated, the web vitals measure your machine, not the site.


// ---
// The shared flow takes a page, so both scenarios can reuse it.
// It returns the viewport width so we can prove which device we emulated.


// ---
// Desktop: a browser context is an isolated profile (own cookies, own storage).
// newContext takes the options you know from Playwright: viewport, locale, timezone.
// Common mistake: one context shared by all iterations. Then cookies leak between users.

    // ---
    // Close the page AND the context. A VU can hold only one context at a time,
    // so a context left open makes the next iteration fail.


// ---
// Phone: "devices" is a table of ready-made settings (viewport, user agent, touch).
// Spread one into newContext to emulate that device.
// It emulates the screen and the user agent. It does NOT emulate a slow phone CPU.
