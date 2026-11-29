// Redirects and response headers
// Run: k6 run 06c_redirects_headers.js
// QuickPizza has no redirecting endpoint, so redirects use the helper server on 18100
// (start it with: ./helpers/start.sh). Response headers come from QuickPizza itself.

// --- keep
// Imports and URLs.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const HELPER_URL = __ENV.HELPER_URL || 'http://localhost:18100';

export default function () {
  // ---
  // Response headers are the answer's labels. res.headers is an object of them.
  // Print the names, so you know what this server really sends.


  // ---
  // k6 writes header names in one fixed form: Content-Type, capital letters.
  // Trap: res.headers['content-type'] is undefined, even though HTTP names ignore case.


  // ---
  // Redirects. k6 follows them by default, up to 10 hops, like a browser.
  // You see the FINAL response: status 200, and res.url is where you ended up.


  // ---
  // To test the redirect itself, turn following off for this one request.
  // Now we see the 301 and the Location response header that says where to go.
  // Use this for login flows where the redirect IS the result you must check.


  // ---
  // Each hop is a real request. Three hops plus the landing page is four requests,
  // and four entries in http_reqs. A redirect chain on a hot path multiplies your load.
