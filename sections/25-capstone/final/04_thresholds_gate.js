// Capstone: thresholds and the gate
// THE entry point of the capstone test.
//   k6 run -e PROFILE=smoke 04_thresholds_gate.js          under 30 s, proves the script works
//   k6 run -e PROFILE=short 04_thresholds_gate.js          60 s at planned peak
//   k6 run -e PROFILE=load  04_thresholds_gate.js          5 min at planned peak (the real run)
//   k6 run -e PROFILE=spike 04_thresholds_gate.js          3 min with the 3x browse spike in the middle
// Exit code 0 = every SLO held. Exit code 99 = at least one threshold failed. That is the gate.

// --- keep
// Setup that is not typed on camera.
import { scenarios } from './02_workload_model.js';
export { setup, browse, buy, report } from './03_scripts_and_data.js';

const slos = JSON.parse(open('../../../capstone/slos.json'));
const PROFILE = __ENV.PROFILE || 'smoke';

// ---
// Thresholds are GENERATED from slos.json. One loop turns every SLO line
// into a threshold on the request with that name tag. If the product owner
// changes a number in the document, the gate changes with it.
const thresholds = {};
for (const slo of slos.slos) {
  const limits = [`p(95)<${slo.p95_ms}`];
  if (slo.p99_ms) limits.push(`p(99)<${slo.p99_ms}`);
  thresholds[`http_req_duration{name:${slo.request}}`] = limits;
}

// ---
// S4: it works. Two views of "works": the transport (failed requests) and
// the content (checks). A test can have zero failed requests and still get
// wrong pages, so both are gated.
thresholds.http_req_failed = [`rate<${slos.error_rate_max}`];
thresholds.checks = [`rate>${slos.checks_min}`];

// ---
// S5: the test is valid. Dropped iterations mean we did not deliver the
// planned load. The limit is a share of the planned iterations, so we count
// them from the scenarios. Smoke has no arrival rate, so it has no such limit.
let planned = 0;
for (const s of Object.values(scenarios)) {
  if (s.executor === 'constant-arrival-rate') planned += (s.rate / 60) * parseInt(s.duration, 10) * (s.duration.endsWith('m') ? 60 : 1);
}
if (planned > 0) thresholds.dropped_iterations = [`count<${Math.max(1, Math.floor(planned * slos.dropped_iterations_share_max))}`];

// ---
// S6, the spike profile only: the error budget is wider while the spike is
// on, and we add a "recovery" check on the browse scenario that keeps
// running after the spike scenario has ended.
if (PROFILE === 'spike') {
  thresholds.http_req_failed = [`rate<${slos.spike.error_rate_max}`];
  thresholds['http_req_failed{scenario:browse}'] = [`rate<${slos.spike.error_rate_max}`];
}

// ---
// Smoke must not fail on speed: one cold request on a cold JVM is slow and
// says nothing. In smoke we keep only "does it work".
const smokeThresholds = { http_req_failed: ['rate<0.01'], checks: ['rate>0.99'] };

export const options = {
  scenarios,
  thresholds: PROFILE === 'smoke' ? smokeThresholds : thresholds,
  // p99 must be computed to be gated or reported: it is not in the default list
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};
