// The slow downstream service; timeouts and retries
// Symptom: our service is slow, our code and our database are idle.
// Round:   bash ../run_lab.sh 06_slow_downstream.js slow_supplier
// Evidence trail:
//   1. k6: recommendations take 2-3 s (or time out); with RETRIES=1 the request count doubles
//   2. Grafana > SlowShop service > "Outgoing HTTP (supplier) p95" jumps to seconds;
//      "Tomcat threads busy" climbs: every worker thread is waiting for the supplier
//   3. Tempo: in the trace, the long span is the CLIENT span "GET" to supplier:8082
// Fix: a timeout on the client plus a fallback (healthy SlowShop: 800 ms, then local data).

// --- keep
// Setup that is not typed on camera.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { BASE, rnd, steady } from './lib/lab.js';

// ---
// Count two things k6 does not count for us: requests that hit OUR timeout
// and the retries we send because of it.
const timeouts = new Counter('client_timeouts');
const retries = new Counter('retries');
const RETRIES = Number(__ENV.RETRIES || 0);

export const options = {
  scenarios: { recs: steady(Number(__ENV.RATE || 20), __ENV.DURATION || '30s', 200) },
  thresholds: {
    'http_req_duration{name:GET /api/products/:id/recommendations}': ['p(95)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

// ---
// The client-side timeout. A real browser or mobile app does not wait 60
// seconds (the k6 default), so the test should not either. k6 reports a
// timeout as status 0 with error_code 1050.
function getRecommendations(id) {
  return http.get(`${BASE}/api/products/${id}/recommendations`, {
    tags: { name: 'GET /api/products/:id/recommendations' },
    timeout: '1500ms',
  });
}

// ---
// A retry loop like many clients have. Run once with RETRIES=0 and once with
// RETRIES=1 while the fault is on: the slow service now gets twice the load
// exactly when it can least handle it. That is a retry storm.
// If you must retry: few attempts, a pause that grows, and only for safe requests.
export default function () {
  const id = rnd(1, 10000);
  let res = getRecommendations(id);
  for (let attempt = 1; attempt <= RETRIES && res.status === 0; attempt++) {
    timeouts.add(1);
    retries.add(1);
    sleep(0.2 * attempt);
    res = getRecommendations(id);
  }
  // ---
  // The last answer decides. A timeout here is a failed user action.
  if (res.error_code === 1050) timeouts.add(1);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'got a list': (r) => r.status === 200 && Array.isArray(r.json()),
  });
}
