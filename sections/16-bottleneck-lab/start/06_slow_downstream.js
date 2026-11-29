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


// ---
// The client-side timeout. A real browser or mobile app does not wait 60
// seconds (the k6 default), so the test should not either. k6 reports a
// timeout as status 0 with error_code 1050.


// ---
// A retry loop like many clients have. Run once with RETRIES=0 and once with
// RETRIES=1 while the fault is on: the slow service now gets twice the load
// exactly when it can least handle it. That is a retry storm.
// If you must retry: few attempts, a pause that grows, and only for safe requests.

  // ---
  // The last answer decides. A timeout here is a failed user action.
