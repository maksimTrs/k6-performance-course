// Watching the load generator itself: CPU, memory, network
// Run (two runs, same target rate):
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=loadgen-light -e WORK=0   09_loadgen_health.js
//   k6 run -o opentelemetry --tag testid=loadgen-heavy -e WORK=20000 09_loadgen_health.js
// On a machine with 8 cores or fewer, give the heavy run half of them: -e VUS=4
// Watch: Grafana > "Load generator health".
//
// If k6 cannot keep up, it quietly sends LESS load than you asked for,
// and the response times still look fine, because the server is having
// an easy day. You then report "the system handles 300 requests per
// second" when it only ever got a part of that. This script makes that happen on
// purpose, so you know what it looks like before it happens by accident.

// --- keep
// Imports and settings. Already in the file, not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import crypto from 'k6/crypto';
import { Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
// How much pointless CPU work each iteration does, in hash rounds.
const WORK = Number(__ENV.WORK || 0);
// How many VUs k6 may use. Each busy VU keeps about one CPU core busy.
const VUS = Number(__ENV.VUS || 8);

// ---
// A Trend of our own: how long the JavaScript took, not counting the
// HTTP call. The server never sees this time. It is pure generator cost.
const scriptTime = new Trend('script_time', true);

// ---
// An open model: we ask for 300 iterations per second and give k6 only
// a few VUs to do it with (8 by default). If one iteration takes too
// long, they are not enough, k6 cannot start iterations on time, and it
// counts each one it had to skip in the metric dropped_iterations. That metric is the
// clearest "the generator is the bottleneck" signal k6 has.
export const options = {
  scenarios: {
    steady: {
      executor: 'constant-arrival-rate',
      rate: 300,
      timeUnit: '1s',
      duration: '40s',
      preAllocatedVUs: VUS,
      maxVUs: VUS,
    },
  },
  thresholds: {
    // A threshold on dropped_iterations turns "the generator could not
    // keep up" into a failed run instead of a quiet wrong result.
    dropped_iterations: ['count==0'],
  },
};

// ---
// The busy work stands for everything expensive a real script does
// between requests: parsing large JSON bodies, building big payloads,
// signing requests, heavy checks. Here it is a hash in a loop.
function burn(rounds) {
  let h = 'k6';
  for (let i = 0; i < rounds; i++) h = crypto.sha256(h, 'hex');
  return h;
}

// ---
// One cheap request, then the work. With WORK=0 an iteration costs
// about a millisecond and a few VUs manage 300 per second with ease.
// With WORK=20000 an iteration needs about 50 ms of CPU, every VU is
// busy, and k6 burns one full CPU core per VU to send only part of the
// requests. http_req_duration does not get worse. Only the rate drops.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`, { tags: { name: 'GET /api/quotes' } });
  check(res, { 'status 200': (r) => r.status === 200 });

  const t0 = Date.now();
  burn(WORK);
  scriptTime.add(Date.now() - t0);
}
