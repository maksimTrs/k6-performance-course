// Profiles in Pyroscope: the flame graph of a load test
// Run:
//   source ../../../stack/observability/k6-otel.env
//   k6 run -o opentelemetry --tag testid=profile-demo-1 08_flamegraph_load.js
// Then: Grafana > Explore > Pyroscope > service slowshop > process_cpu / cpu,
//       time range = the test. Or:  python3 08_top_functions.py slowshop 3m
//
// Metrics said WHICH endpoint is slow. A trace said WHICH step. When the
// slow step is "our own code, on the CPU", a trace has nothing more to
// show: one long bar with no children. A profile opens that bar and
// shows the functions inside it.

// --- keep
// Setup that is not typed on camera.
import { sleep } from 'k6';
import { browse, buy, setFault } from './lib/shop.js';
import { contextHeaders, testId } from './lib/context.js';

// ---
// A profiler takes samples: about 100 times a second it writes down
// what each thread is doing. A rare function needs many samples before
// it shows up, so a profile needs TIME and LOAD. 90 seconds at a steady
// rate gives a few thousand samples; a 10-second test gives noise.
// Two phases of 45 seconds, so one run gives us two profiles to compare.
export const options = {
  scenarios: {
    healthy: { executor: 'constant-vus', exec: 'shop', vus: 12, duration: '45s' },
    contended: { executor: 'constant-vus', exec: 'shop', vus: 12, duration: '45s', startTime: '45s' },
    switcher: { executor: 'per-vu-iterations', exec: 'switchFault', vus: 1, iterations: 1, startTime: '45s' },
  },
};

// ---
// The load: half buyers, half browsers. Logging in hashes a password
// and checking out writes to the database, so the CPU profile has
// something to show. No think time between journeys on purpose: for a
// profile we want the server busy, not waiting for us.
export function shop() {
  if (__VU % 2 === 0) buy(() => contextHeaders().headers);
  else browse(() => contextHeaders().headers);
  sleep(0.05);
}

// ---
// At second 45 the lock_contention fault goes ON: checkout then updates
// stock inside one global lock and holds it for 40 ms. CPU use does not
// rise (waiting is free), so the CPU flame graph will NOT show it.
// That is the lesson inside the lesson: pick the profile TYPE that
// matches the symptom. Waiting for a lock shows in the "lock" profile.
export function switchFault() {
  setFault('lock_contention', true, { baggage: `testid=${testId()},scenario=switcher` });
  console.log('lock_contention ON for the second half');
  sleep(44);
}

// ---
// Put it back, always.
export function teardown() {
  setFault('lock_contention', false);
}
