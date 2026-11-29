// Assignment solution, part 2: the JMeter fragment from brief.md as a k6 script.
// Fragment: Thread Group 5 threads, ramp-up 5 s, loop count 4; HTTP defaults localhost:3333;
// GET /api/doughs with an Authorization header, JSON Extractor $.doughs[0].name -> doughName,
// Response Assertion "code 200", Duration Assertion 300 ms, Uniform Random Timer 500-1500 ms.
// Run: k6 run translate_fragment.js
import http from 'k6/http';
import { check, sleep } from 'k6';

// ---
// HTTP Request Defaults and the -J property become constants read from __ENV.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = __ENV.TOKEN || 'abcdef0123456789';

// ---
// "5 threads, loop count 4" is a fixed amount of work per thread:
// per-vu-iterations does exactly that, 5 VUs x 4 iterations = 20.
// JMeter's 5 s ramp-up starts one thread per second; k6 has no ramp inside
// this executor, so we delay each VU's first iteration ourselves (below).
// The Duration Assertion becomes a threshold: a rule on the whole run.
export const options = {
  scenarios: {
    thread_group: { executor: 'per-vu-iterations', vus: 5, iterations: 4, maxDuration: '30s' },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:doughs}': ['p(95)<300'],
    checks: ['rate==1'],
  },
};

export default function () {
  // ---
  // The ramp-up: VU 1 starts at once, VU 2 after 1 s, and so on.
  // Only on the first iteration (__ITER is 0).
  if (__ITER === 0) sleep(__VU - 1);

  // ---
  // HTTP Sampler + Header Manager. The name tag is what the threshold filters on.
  const res = http.get(`${BASE_URL}/api/doughs`, {
    headers: { Authorization: `Token ${TOKEN}` },
    tags: { name: 'doughs' },
  });

  // ---
  // JSON Extractor -> a variable. Response Assertion -> check.
  // Optional chaining keeps a failed request from throwing here.
  const doughName = res.json('doughs')?.[0]?.name;
  check(res, {
    'code 200': (r) => r.status === 200,
    'dough name extracted': () => typeof doughName === 'string' && doughName.length > 0,
  });

  // ---
  // Uniform Random Timer 500-1500 ms -> a random sleep in seconds.
  sleep(0.5 + Math.random());
}
