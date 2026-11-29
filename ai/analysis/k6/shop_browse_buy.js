// The test behind every result in Section 24: browse and buy on SlowShop.
// It writes summary.json through handleSummary; ai/analysis/run_test.sh adds the run metadata.
//   bash ai/analysis/run_test.sh baseline
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

const BASE_URL = __ENV.SHOP_URL || 'http://localhost:8081';
const PASSWORD = __ENV.SHOP_PASSWORD || 'Passw0rd!'; // seeded demo password
const OUT_DIR = __ENV.OUT_DIR || '.';

// One threshold per endpoint. Besides pass/fail, this is what makes k6 put a separate
// row per endpoint into the summary; without them the summary only has the global numbers.
const ENDPOINTS = {
  'GET /api/products': 300,
  'GET /api/products/{id}': 300,
  'GET /api/products/{id}/recommendations': 500,
  'POST /api/auth/login': 500,
  'POST /api/cart/items': 300,
  'POST /api/orders': 500,
};
const perEndpoint = {};
for (const [name, budget] of Object.entries(ENDPOINTS)) {
  perEndpoint[`http_req_duration{name:${name}}`] = [`p(95)<${budget}`];
}

export const options = {
  scenarios: {
    browse_buy: {
      executor: 'ramping-vus',
      stages: [
        { duration: '5s', target: 10 },
        { duration: '18s', target: 10 },
        { duration: '2s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    http_req_duration: ['p(95)<500'],
    ...perEndpoint,
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max', 'count'],
};

let token = null;

function call(method, name, path, body, auth) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = `Bearer ${token}`;
  const res = http.request(method, BASE_URL + path, body ? JSON.stringify(body) : null, { headers, tags: { name } });
  check(res, { [`${name} ok`]: (r) => r.status >= 200 && r.status < 300 });
  return res;
}

export default function () {
  if (!token) {
    const email = `user${30000 + exec.vu.idInTest}@example.test`;
    const login = call('POST', 'POST /api/auth/login', '/api/auth/login', { email, password: PASSWORD });
    token = login.status === 200 ? login.json('token') : null;
    if (!token) return;
  }
  const productId = 1 + Math.floor(Math.random() * 5000);
  call('GET', 'GET /api/products', `/api/products?page=${1 + Math.floor(Math.random() * 20)}&size=20`);
  sleep(0.3 + Math.random() * 0.4);
  call('GET', 'GET /api/products/{id}', `/api/products/${productId}`);
  call('GET', 'GET /api/products/{id}/recommendations', `/api/products/${productId}/recommendations`);
  sleep(0.3 + Math.random() * 0.4);
  // One visit in three buys.
  if (Math.random() < 0.34) {
    call('POST', 'POST /api/cart/items', '/api/cart/items', { productId, qty: 1 }, true);
    call('POST', 'POST /api/orders', '/api/orders', {}, true);
  }
  sleep(0.3 + Math.random() * 0.4);
}

// The data object here is the machine-readable summary. We save all of it;
// 02_build_results_pack.py decides what a model needs to see.
export function handleSummary(data) {
  return {
    [`${OUT_DIR}/summary.json`]: JSON.stringify(data, null, 2),
    // Defining handleSummary switches off the normal end-of-test text. Print it ourselves.
    stdout: textSummary(data, { indent: ' ', enableColors: false }),
  };
}
