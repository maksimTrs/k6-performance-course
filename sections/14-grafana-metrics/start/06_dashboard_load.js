// Building the k6 dashboard: rate, errors, percentiles by scenario
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=dash-demo 06_dashboard_load.js
// While it runs, build the panels in Grafana from 06_dashboard_queries.md.
// The finished dashboard is "k6 test run" in the folder "k6 course".
//
// A dashboard needs data with some SHAPE to be worth building: two
// scenarios, several request names, a ramp, a few errors, one slow call.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const AUTH = { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' };

// ---
// Two scenarios that behave differently, so "by scenario" has something
// to show. "browse" ramps virtual users up and down: a closed model.
// "order" starts 3 new orders per second no matter how slow they are:
// an open model. Their lines on the dashboard will not look alike.


// ---
// The browse journey: three cheap reads, each with its own name tag so
// each gets its own line in "p95 by request name".


  // ---
  // Something to find on the error panels. About 1 iteration in 20 asks
  // QuickPizza for a 500 on purpose. In a real test you do not plant
  // errors; here we need some so the panel is not an empty box.


// ---
// The order journey: one POST that does real work, and one call that is
// slow on purpose (300 ms), so the percentile panels have a clear
// "slowest request name" to point at.
