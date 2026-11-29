// Memory leak under soak; GC pauses
// Symptom: everything is fine for minutes, then pauses appear, then OutOfMemoryError.
// Round (3 minutes each way, the one long run of this section):
//          bash ../run_lab.sh 05_memory_leak_soak.js memory_leak
// Evidence trail:
//   1. k6: response times look healthy for a long time. That is the trap.
//   2. this script: server_old_gen_mb and server_leak_mb rise for the whole run
//   3. Grafana > SlowShop service > "Heap": a sawtooth whose LOW points climb (total heap alone proves nothing);
//      "GC pause time per second" rises when the heap is nearly full
//   4. Pyroscope > slowshop > alloc profile: who allocates (LeakFilter)
// Fix: bound the list (here: switch the fault off, which also frees the memory).

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { Trend, Gauge } from 'k6/metrics';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// Custom metrics for numbers that live on the SERVER. k6 only sees response
// times; a leak does not change response times until it is too late.
// "Old generation" is the part of the Java heap where long-lived objects
// end up. Total heap goes up and down all the time (a sawtooth); the old
// generation of a healthy service stays level. That is the one to watch.
const oldGenMb = new Trend('server_old_gen_mb');
const oldGenGrowthMb = new Gauge('server_old_gen_growth_mb');
const leakMb = new Trend('server_leak_mb');
let firstOldGen = null;

// ---
// A soak is a normal load held for a long time. 80 requests per second is
// easy for this app. The second scenario is one VU that asks the server for
// its memory numbers every 10 seconds.
const DURATION = __ENV.DURATION || '3m';
export const options = {
  scenarios: {
    shop: steady(Number(__ENV.RATE || 80), DURATION, 100),
    watch: { executor: 'constant-arrival-rate', rate: 1, timeUnit: '10s', duration: DURATION, preAllocatedVUs: 1, exec: 'watch' },
  },
  // ---
  // The response-time threshold passes even with the leak. The memory
  // thresholds are the ones that catch it: the old generation may not grow
  // by more than 60 MB during the run, and the app's leak gauge stays at zero.
  thresholds: {
    'http_req_duration{name:GET /api/products}': ['p(95)<50'],
    server_old_gen_growth_mb: ['value<60'],
    server_leak_mb: ['max<1'],
  },
};

export default function () {
  const res = http.get(`${BASE}/api/products?page=${rnd(1, 100)}`, { tags: { name: 'GET /api/products' } });
  check(res, { 'status is 200': (r) => r.status === 200 });
}

// ---
// Spring Boot's actuator answers one metric as JSON. We read the old
// generation and the app's own leak gauge. In a real project you would read
// these from Prometheus; reading them here puts them into the k6 summary.
export function watch() {
  const tag = { tags: { name: 'actuator' } };
  const old = http.get(`${BASE}/actuator/metrics/jvm.memory.used?tag=id:G1%20Old%20Gen`, tag);
  const leak = http.get(`${BASE}/actuator/metrics/slowshop.leak.bytes`, tag);
  // ---
  // The values are bytes: convert to MB. The first reading is the starting
  // point; the gauge keeps "how much more than at the start". Only one VU
  // runs this function, so a plain variable is enough to remember it.
  const oldNow = old.json('measurements.0.value') / 1048576;
  if (firstOldGen === null) firstOldGen = oldNow;
  oldGenMb.add(oldNow);
  oldGenGrowthMb.add(oldNow - firstOldGen);
  leakMb.add(leak.json('measurements.0.value') / 1048576);
}
