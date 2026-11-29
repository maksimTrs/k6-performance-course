// The HTTP QUERY method with http.query (new in k6 v2.4)
// Run: k6 run 06b_http_query.js
// QUERY (RFC 10008) is "a GET with a body": safe and repeatable like GET, but the
// search filter travels in the body instead of a long URL.
// QuickPizza local does not implement QUERY (it answers 405), so this uses the
// helper server: QUERY http://localhost:18100/search  (start it with ./helpers/start.sh)

// --- keep
// Imports and URLs.
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const HELPER_URL = __ENV.HELPER_URL || 'http://localhost:18100';

export default function () {
  // ---
  // Why QUERY exists. A complex search in a GET needs a long query string: it has a
  // length limit, it lands in access logs, and it is awkward to encode.
  // Teams used POST instead, but POST says "this changes something", so caches
  // and retries treat it as unsafe. QUERY is the honest verb for "search with a body".
  const filter = { maxPrice: 12, vegetarian: true };

  // ---
  // http.query takes the same arguments as http.post: url, body, params.
  const res = http.query(`${HELPER_URL}/search`, JSON.stringify(filter), {
    headers: { 'Content-Type': 'application/json' },
  });
  console.log(`method sent: ${res.request.method}, status: ${res.status}`);
  console.log(`found ${res.json('total')}: ${res.json('items.#.name')}`);

  // ---
  // Check the search like any other response. Every pizza must match the filter.
  check(res, {
    'QUERY returns 200': (r) => r.status === 200,
    'all results are vegetarian': (r) => r.json('items').every((p) => p.vegetarian),
    'all results cost 12 or less': (r) => r.json('items').every((p) => p.price <= 12),
  });

  // ---
  // The method is new, so many servers do not know it yet. QuickPizza answers 405
  // Method Not Allowed. Check that your target supports QUERY before you plan a test around it.
  const notYet = http.query(`${BASE_URL}/api/pizza`, JSON.stringify(filter));
  console.log(`QuickPizza answers QUERY with ${notYet.status} ${notYet.status_text}`);

  // ---
  // The method shows up in the metric tags, so you can threshold on it:
  //   http_req_duration{method:QUERY}
  check(res, { 'request method is QUERY': (r) => r.request.method === 'QUERY' });
}
