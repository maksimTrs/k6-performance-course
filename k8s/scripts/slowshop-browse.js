// k6 script for TestRuns against SlowShop INSIDE the cluster (SlowShop on Kubernetes, and the autoscaling lesson).
// Mounted from the ConfigMap "slowshop-browse" at /test/slowshop-browse.js.
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://slowshop.default.svc.cluster.local:8081';
const RATE = Number(__ENV.RATE || 50);
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

export const options = {
  scenarios: {
    browse: {
      executor: 'constant-arrival-rate',
      rate: RATE,
      timeUnit: '1s',
      duration: __ENV.DURATION || '30s',
      preAllocatedVUs: 20,
      maxVUs: RATE * 4,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:GET /api/products}': ['p(95)<200'],
    'http_req_duration{name:GET /api/products/:id}': ['p(95)<200'],
  },
};

export default function () {
  const list = http.get(`${BASE}/api/products?page=${rnd(1, 100)}&size=20`, { tags: { name: 'GET /api/products' } });
  check(list, { 'list is 200': (r) => r.status === 200 });
  const res = http.get(`${BASE}/api/products/${rnd(1, 10000)}`, { tags: { name: 'GET /api/products/:id' } });
  check(res, { 'product is 200': (r) => r.status === 200 });
}
