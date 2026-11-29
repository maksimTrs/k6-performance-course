// Mistake 5  No correlation (FIXED). Target: SlowShop.
// Every dynamic value is read from the response that created it.
//   k6 run m5_no_correlation_fixed.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.SHOP_URL || 'http://localhost:8081';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 2, iterations: 4, thresholds: { checks: ['rate>0.99'] } };

export default function () {
  // ---
  // Correlation step 1: keep the login response and take the token out of it.
  // res.json('token') reads one field; it returns undefined if the field is missing.


  // ---
  // Guard: no token means the rest of the journey cannot work. Fail one check and
  // stop this iteration, instead of sending three requests that we know are broken.


  // ---
  // The journey creates an order: put one product in the cart, then check out.


  // ---
  // Correlation step 2: the order id comes from the checkout response.
  // The name tag is the route, so the id does not create a new metric series (mistake 8).
