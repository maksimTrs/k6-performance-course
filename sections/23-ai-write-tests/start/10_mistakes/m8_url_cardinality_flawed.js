// Mistake 8  One metric series per URL (FLAWED on purpose).
// It runs and passes. The damage is in the metrics: run it with a JSON output and count names.
//   k6 run --out json=m8_flawed.json m8_url_cardinality_flawed.js
//   grep -o '"name":"http://[^"]*"' m8_flawed.json | sort -u | wc -l      -> one per rating id
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const AUTH = { headers: { 'Content-Type': 'application/json', Authorization: `Token ${__ENV.TOKEN || 'abcdef0123456789'}` } };

export const options = {
  vus: 2,
  iterations: 20,
  // ---
  // The AI wanted a threshold on "the rating endpoint" and wrote the URL of ONE rating.
  // No request ever has exactly this name tag, so the threshold has no data and passes.


// ---
// Each iteration creates a rating and reads it back by id.
// k6 uses the full URL as the `name` tag by default, so every id is a new time series:
// /api/ratings/101, /api/ratings/102 ... In Prometheus that is a new series per request.
// Dashboards get slow, and "p95 of the rating endpoint" cannot be asked at all.
