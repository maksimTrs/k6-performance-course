// Reading the cloud report; Cloud Insights
//
// needs-owner-account. A script built to make the cloud report worth reading:
// named requests, groups, checks that sometimes fail, a custom metric, and one
// threshold that is crossed on purpose. Run it, then walk through the report.
//
//   k6 cloud run --local-execution 05_report_tour.js
//
// Dry run without an account:   k6 run 05_report_tour.js      (exit code 99 is expected)
// Target: QuickPizza on http://localhost:3333 (local only).
// Run for real on 2026-11-20: thresholds 2/3 (slow_report fails on purpose), checks, HTTP tree by group, Cloud Insights.

// --- keep
// Imports and the target. Already there, not typed.
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.QP_TOKEN || 'abcdef0123456789';

// ---
// A custom metric shows up in the report next to the built-in ones, under the
// name you give it. This one measures a business number: calories of the
// pizza the app recommended.


// ---
// A shape with a ramp, so the overview graph has something to show:
// response time and request rate should be read against the VU line.
// The second threshold is too strict on purpose. In the report it is the red
// row in the Thresholds tab, and the run is marked as failed.

  // ---
  // Groups become collapsible sections in the report's HTTP tab.
  // Use a few, named after user actions. Never build group names from data.


  // ---
  // The Checks tab lists every check with its pass rate.
  // The calorie check fails for some pizzas, so the tab shows a rate that is
  // neither 0 nor 100 percent, which is what real tests look like.


  // ---
  // One slow endpoint, so that one row in the HTTP tab stands out and the
  // strict threshold above has a reason to fail.
