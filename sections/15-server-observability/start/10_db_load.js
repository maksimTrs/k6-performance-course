// Load file: Order history under load, with the missing_index fault
// Run by 10_database_view.sh. By hand:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=db-demo-1 -e FAULT=on 10_db_load.js
//
// Nothing to type here. It is the buyer journey plus one more request,
// "my orders", which is the query this lesson examines in the database.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, setFault } from './lib/shop.js';
import { contextHeaders, testId } from './lib/context.js';

export const options = {
  scenarios: {
    history: { executor: 'constant-vus', vus: 10, duration: __ENV.DURATION || '30s' },
  },
};

export function setup() {
  if (__ENV.FAULT === 'on') setFault('missing_index', true, { baggage: `testid=${testId()},scenario=setup` });
}

export default function () {
  const n = 1 + Math.floor(Math.random() * 50000);
  const login = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: `user${n}@example.test`, password: 'Passw0rd!' }),
    { headers: Object.assign({ 'Content-Type': 'application/json' }, contextHeaders().headers), tags: { name: 'POST /api/auth/login' } },
  );
  if (!check(login, { 'login 200': (r) => r.status === 200 })) return;
  const orders = http.get(`${BASE_URL}/api/orders?page=1`, {
    headers: Object.assign({ Authorization: `Bearer ${login.json('token')}` }, contextHeaders().headers),
    tags: { name: 'GET /api/orders' },
  });
  check(orders, { 'orders 200': (r) => r.status === 200 });
  sleep(0.2);
}

export function teardown() {
  // The .sh file switches the fault off itself, after it has looked at the
  // database with the index still missing. Set KEEP_FAULT=1 for that.
  if (__ENV.FAULT === 'on' && !__ENV.KEEP_FAULT) setFault('missing_index', false);
}
