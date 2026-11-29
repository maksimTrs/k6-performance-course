// Thread pool saturation and queueing
// Symptom: response time grows and grows, but CPU is almost idle.
// Round:   bash ../run_lab.sh 04_thread_pool_saturation.js thread_starve
// Evidence trail:
//   1. k6: the product page climbs to the timeout, the product LIST on the same server stays fast;
//      http_req_waiting carries all the time; dropped_iterations > 0
//   2. Grafana > SlowShop service > "CPU": low.  "Tomcat threads busy" climbing, "Threads by state"
//   3. thread dump (/actuator/threaddump): 2 workers in Thread.sleep, the request threads wait for them
// The arithmetic: 2 workers x 100 ms each = 20 requests per second, whatever the hardware.
// Fix: do not block a small pool (here: switch the fault off).

// --- keep
// Imports and the lab helpers.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// 30 product pages per second arrive, the faulty server finishes 20. The
// other 10 queue up every second. A queue that grows by 10 per second means
// the wait grows by half a second per second: latency never settles.
const RATE = Number(__ENV.RATE || 30);
const DURATION = __ENV.DURATION || '30s';
export const options = {
  scenarios: {
    // ---
    // maxVUs is the size of OUR queue. When all 150 VUs are waiting, k6
    // drops iterations instead of opening more connections. Without a cap,
    // a test against a saturated server eats memory on the load generator.
    product: Object.assign(steady(RATE, DURATION, 150), { exec: 'product' }),
    // ---
    // A control group: the product LIST does not use the small pool. If it
    // stays fast while the product page dies, the machine is fine and the
    // problem is one resource inside one code path.
    control: Object.assign(steady(RATE, DURATION, 50), { exec: 'list' }),
  },
  thresholds: {
    'http_req_duration{name:GET /api/products/:id}': ['p(95)<100'],
    'http_req_duration{name:GET /api/products}': ['p(95)<100'],
    // time to first byte = time spent waiting INSIDE the server
    'http_req_waiting{name:GET /api/products/:id}': ['p(95)<100'],
    dropped_iterations: ['count<10'],
  },
};

// ---
// A short timeout, so one stuck request costs 5 seconds, not the default 60.
// The URL has an id in it, so we set the name tag: otherwise every product
// becomes its own time series.
export function product() {
  const res = http.get(`${BASE}/api/products/${rnd(1, 10000)}`, {
    tags: { name: 'GET /api/products/:id' },
    timeout: '5s',
  });
  check(res, { 'product is 200': (r) => r.status === 200 });
}

// ---
// The control request, same server, same moment.
export function list() {
  const res = http.get(`${BASE}/api/products?page=${rnd(1, 100)}`, {
    tags: { name: 'GET /api/products' },
    timeout: '5s',
  });
  check(res, { 'list is 200': (r) => r.status === 200 });
}
