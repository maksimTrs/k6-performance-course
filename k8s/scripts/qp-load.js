// Shared k6 script for the distributed-k6 TestRuns (QuickPizza inside the cluster).
// The operator mounts it from a ConfigMap at /test/qp-load.js in every runner pod.
import http from 'k6/http';
import { check } from 'k6';

// Inside the cluster we use the Service DNS name, not localhost.
const BASE = __ENV.BASE_URL || 'http://quickpizza.default.svc.cluster.local:3333';
const RATE = Number(__ENV.RATE || 40);
const DURATION = __ENV.DURATION || '30s';

export const options = {
  scenarios: {
    pizza: {
      // Open model: RATE requests per second IN TOTAL.
      // With parallelism 4 each runner gets a quarter of it.
      executor: 'constant-arrival-rate',
      rate: RATE,
      timeUnit: '1s',
      duration: DURATION,
      preAllocatedVUs: RATE,
      maxVUs: RATE * 4,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({ maxCaloriesPerSlice: 1000 }), {
    headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
  });
  check(res, { 'pizza is 200': (r) => r.status === 200 });
}
