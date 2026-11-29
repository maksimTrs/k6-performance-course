// Autoscaling under a spike test
// Target: SlowShop in the kind cluster (the Kubernetes section), one pod limited to 1 CPU, with an autoscaler:
//   bash k8s/metrics-server.sh ; kubectl apply -f k8s/hpa.yaml
// Run (two terminals):  bash k8s/watch-hpa.sh          and          k6 run 04_autoscale_spike.js
// The question is not "does it scale". It is "what do users get WHILE it scales".

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
const BASE = __ENV.BASE_URL || 'http://localhost:30081';
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const BASE_RATE = Number(__ENV.BASE_RATE || 100);
const SPIKE_RATE = Number(__ENV.SPIKE_RATE || 1500);

// ---
// A spike has four parts: normal load, a jump in a few seconds, a hold at
// the top, and normal load again. The jump must be fast. An autoscaler
// handles a slow ramp easily; real spikes (a push notification, a TV ad)
// arrive in seconds.
const stages = [
  { target: BASE_RATE, duration: '30s' },
  { target: SPIKE_RATE, duration: '10s' },
  { target: SPIKE_RATE, duration: __ENV.HOLD || '150s' },
  { target: BASE_RATE, duration: '10s' },
  { target: BASE_RATE, duration: '30s' },
];

export const options = {
  scenarios: {
    spike: {
      // ---
      // Arrival rate again: users keep coming whether the pods are ready or
      // not. With a fixed number of VUs the slow server would slow the test
      // down and the spike would flatten itself.
      executor: 'ramping-arrival-rate',
      startRate: BASE_RATE,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 1500,
      stages,
    },
  },
  // ---
  // We expect the first part of the spike to hurt, so the thresholds are
  // about the whole run: how much pain in total. The interesting numbers
  // are in the timeline (Grafana, k6 test run dashboard), not in one p95.
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
    dropped_iterations: ['count<2000'],
  },
};

// ---
// The product list costs the pod real CPU, which is what the autoscaler
// watches. A test that only calls /health would never trigger scaling.
export default function () {
  const res = http.get(`${BASE}/api/products?page=${rnd(1, 100)}&size=50`, {
    tags: { name: 'GET /api/products' },
    timeout: '5s',
  });
  check(res, { 'status is 200': (r) => r.status === 200 });
}
