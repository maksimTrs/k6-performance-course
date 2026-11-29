// The gate. Thresholds on speed AND on evidence: a run only passes when the app
// kept its promises and the test really did what it was asked to do.
import type { Options } from 'k6/options';
import type { Slo, SuiteDefinition, Workload } from './types.ts';

export function createThresholds(slo: Slo, workload: Workload, suite: SuiteDefinition): NonNullable<Options['thresholds']> {
  // ---
  // Smoke runs a handful of journeys, so its evidence floor is three, not fifty.
  const minimum = workload === 'smoke' ? 3 : slo.minimumSamples;
  // ---
  // Run-wide rules, measured on the measure phase only. Few failed business
  // requests; every check passed; no failed logins, no test bugs, no data run out.
  const gates: NonNullable<Options['thresholds']> = {
    'http_req_failed{phase:measure,kind:api}': [`rate<${slo.httpFailureRate}`],
    'checks{phase:measure}': ['rate==1'],
    'auth_failures{phase:measure}': ['count==0'],
    'harness_errors{phase:measure}': ['count==0'],
    'data_exhausted{phase:measure}': ['count==0'],
  };
  // ---
  // Under load, k6 must never have skipped a planned journey start. A dropped
  // iteration means the test did not deliver the load we claim it did.
  if (workload !== 'smoke') gates['dropped_iterations{phase:measure}'] = ['count==0'];
  // ---
  // Per journey: enough of them started and finished, few failed, and (not for
  // smoke) the time the customer waited is inside the promise.
  for (const { name } of suite.journeys) {
    const filter = `{phase:measure,journey:${name}}`;
    gates[`journey_started${filter}`] = [`count>=${minimum}`];
    gates[`journey_completed${filter}`] = [`count>=${minimum}`];
    gates[`journey_failed${filter}`] = [`rate<${slo.journeyFailureRate}`];
    if (workload !== 'smoke') gates[`journey_duration${filter}`] = [`p(95)<${slo.journeyP95Ms}`, `p(99)<${slo.journeyP99Ms}`];
  }
  // ---
  // Per endpoint: every endpoint we promised to call was called often enough,
  // and (not for smoke) answered within its promise.
  for (const endpoint of suite.endpoints) {
    const filter = `{phase:measure,endpoint:${endpoint}}`;
    gates[`http_reqs${filter}`] = [`count>=${minimum}`];
    if (workload !== 'smoke') gates[`http_req_duration${filter}`] = [`p(95)<${slo.endpointP95Ms}`, `p(99)<${slo.endpointP99Ms}`];
  }
  return gates;
}
