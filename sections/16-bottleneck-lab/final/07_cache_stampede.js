// Cache stampede
// Symptom: fast most of the time, with a spike every few seconds, like a heartbeat.
// Round:   bash ../run_lab.sh 07_cache_stampede.js cache_stampede
// Evidence trail:
//   1. k6: median is tiny, p95 and max are huge. A big gap between med and p95 means
//      "two different kinds of request", here cache hit and cache miss
//   2. Grafana > SlowShop service > "Duration: percentiles": regular spikes, one per expiry
//   3. actuator slowshop_report_cache_total{result="miss"}: many misses per expiry, not one
//   4. Database > "Top statements by time spent": the report query runs in bursts
// Fix: one caller recomputes, the others wait or get the old value (lock), and a longer TTL.

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, steady } from './lib/lab.js';

// ---
// Everybody asks for the SAME report, like a dashboard on many screens.
// 40 requests per second, so around the moment the cache expires there are
// always several requests in flight. Each of them finds the cache empty.
const RATE = Number(__ENV.RATE || 40);
export const options = {
  scenarios: { report: steady(RATE, __ENV.DURATION || '30s', 300) },
  // ---
  // Print the median next to the high percentiles. For this bug the SHAPE of
  // the numbers is the evidence, not one value.
  summaryTrendStats: ['med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    'http_req_duration{name:GET /api/reports/top-products}': ['p(95)<100', 'p(99)<1500'],
    http_req_failed: ['rate<0.01'],
  },
};

// ---
// days=30 every time: one cache key. A random value here would bypass the
// cache and test the database instead. Know what your test data does to caches.
export default function () {
  const res = http.get(`${BASE}/api/reports/top-products?days=30`, {
    tags: { name: 'GET /api/reports/top-products' },
    timeout: '10s',
  });
  // ---
  // One cold request at the very start is normal (somebody must fill the
  // cache), which is why the threshold is on p95 and p99 and not on max.
  check(res, { 'status is 200': (r) => r.status === 200 });
}
