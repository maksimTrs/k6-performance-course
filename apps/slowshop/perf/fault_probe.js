// Fault probe: one small workload per fault, used to PROVE each fault has a measurable effect.
// Not a lesson file. Run through perf/measure_faults.sh, or by hand:
//   k6 run -e FAULT=n_plus_one perf/fault_probe.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:8081';
const FAULT = __ENV.FAULT || 'n_plus_one';
const LABEL = __ENV.LABEL || 'run';

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || '20s',
  setupTimeout: '30s',
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
  // A threshold on a tag makes k6 keep a separate result for that tag. These can never fail.
  thresholds: {
    'http_req_duration{name:products}': ['max>=0'],
    'http_req_duration{name:report}': ['max>=0'],
    'http_req_duration{name:checkout}': ['max>=0'],
  },
};

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// One token per virtual user, so carts and order lists do not collide.
export function setup() {
  const tokens = [];
  for (let i = 1; i <= options.vus; i++) {
    const res = http.post(`${BASE}/api/auth/login`,
      JSON.stringify({ email: `user${1000 + i}@example.test`, password: 'Passw0rd!' }), { headers: JSON_HEADERS });
    tokens.push(res.json('token'));
  }
  return { tokens };
}

const workloads = {
  // 50 rows per page: healthy = 2 queries, faulty = 52 queries.
  n_plus_one: () => http.get(`${BASE}/api/products?page=${rnd(1, 100)}&size=50`, { tags: { name: 'products' } }),

  // "My orders": filters orders by user_id.
  missing_index: (auth) => http.get(`${BASE}/api/orders?page=1`, { headers: auth, tags: { name: 'orders' } }),

  // Mostly cheap product lists plus a few slow fresh reports that each hold a connection for a long time.
  small_pool: () => (Math.random() < 0.3
    ? http.get(`${BASE}/api/reports/top-products?days=${rnd(1, 365)}&fresh=true`, { tags: { name: 'report' } })
    : http.get(`${BASE}/api/products?page=${rnd(1, 100)}`, { tags: { name: 'products' } })),

  thread_starve: () => http.get(`${BASE}/api/products/${rnd(1, 10000)}`, { tags: { name: 'product' } }),

  memory_leak: () => http.get(`${BASE}/api/products?page=${rnd(1, 100)}`, { tags: { name: 'products' } }),

  slow_supplier: () => http.get(`${BASE}/api/products/${rnd(1, 10000)}/recommendations`, { tags: { name: 'recommendations' } }),

  // Everyone asks for the same cached report: 20 users, 5 requests per second each.
  cache_stampede: () => {
    const res = http.get(`${BASE}/api/reports/top-products?days=30`, { tags: { name: 'report' } });
    sleep(0.2);
    return res;
  },

  // Add one item, then check out.
  lock_contention: (auth) => {
    const headers = Object.assign({}, JSON_HEADERS, auth);
    http.post(`${BASE}/api/cart/items`, JSON.stringify({ productId: rnd(1, 10000), qty: 1 }), { headers, tags: { name: 'cart' } });
    return http.post(`${BASE}/api/orders`, '{}', { headers, tags: { name: 'checkout' } });
  },

  // 20 users, one request every 100 ms each = about 200 requests per second against a limit of 50.
  rate_limit: () => {
    const res = http.get(`${BASE}/api/products/${rnd(1, 10000)}`, { tags: { name: 'product' } });
    sleep(0.1);
    return res;
  },
};

export default function (data) {
  const auth = { Authorization: `Bearer ${data.tokens[(__VU - 1) % data.tokens.length]}` };
  const res = workloads[FAULT](auth);
  check(res, { 'status is 2xx': (r) => r.status >= 200 && r.status < 300 });
}

// One line of JSON per run, so the shell script can build a table.
export function handleSummary(data) {
  const m = data.metrics;
  const d = m.http_req_duration.values;
  const row = {
    fault: FAULT,
    label: LABEL,
    rps: Number(m.http_reqs.values.rate.toFixed(1)),
    avg_ms: Number(d.avg.toFixed(1)),
    med_ms: Number(d.med.toFixed(1)),
    p95_ms: Number(d['p(95)'].toFixed(1)),
    p99_ms: Number(d['p(99)'].toFixed(1)),
    max_ms: Number(d.max.toFixed(1)),
    error_pct: Number((m.http_req_failed.values.rate * 100).toFixed(2)),
  };
  // Mixed workloads: also show each request type on its own.
  for (const name of ['products', 'report', 'checkout']) {
    const sub = m[`http_req_duration{name:${name}}`];
    if (sub && sub.values.max > 0 && (FAULT === 'small_pool' || FAULT === 'lock_contention')) {
      row[`${name}_p95_ms`] = Number(sub.values['p(95)'].toFixed(1));
    }
  }
  return { stdout: JSON.stringify(row) + '\n' };
}
