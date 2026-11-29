// Rate limiting and 429s
// Symptom: a wall of errors at an exact request rate. Not a bottleneck: a rule.
// Round:   bash ../run_lab.sh 09_rate_limiting.js rate_limit
// Evidence trail:
//   1. k6: about half the requests are 429 at 100 requests/second (the limit is 50)
//   2. the 429s are FAST (a millisecond): the server is not struggling, it is refusing
//   3. response header Retry-After: 1 and the body says "rate limit exceeded"
//   4. actuator slowshop_rate_limited_total; Grafana > SlowShop service >
//      "Errors: responses per second by status"
// "Fix": test below the limit, or agree an allow-list for the load generator. Never
//        report a rate limiter as an application bottleneck.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// By default k6 marks every status from 400 up as failed. A 429 is a correct
// answer from a rate limiter, so we tell k6 to expect it. Now http_req_failed
// only counts real breakage, and we count 429s ourselves.


// ---
// 100 requests per second against a limit of 50 per second.

  // ---
  // Two separate promises. Real failures stay under 1 percent, and almost
  // nothing is rate limited. With the limiter on, only the second one fails,
  // and the summary says exactly why.

  // ---
  // Record the 429s and how long they took. A refused request that returns in
  // a millisecond pulls the average response time DOWN, so a rate-limited
  // test can look faster than a healthy one. Always split by status.

  // ---
  // The limiter tells the client when to come back. A polite client waits
  // that long; a load test that ignores it measures the limiter, not the app.
