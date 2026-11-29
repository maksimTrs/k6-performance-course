import type { Options } from 'k6/options';
import type { Slo, Workload, SuiteDefinition } from './types.ts';
export function createThresholds(slo: Slo, workload: Workload, suite: SuiteDefinition): NonNullable<Options['thresholds']> {
  const minimum = workload === 'smoke' ? 3 : slo.minimumSamples;
  const gates: NonNullable<Options['thresholds']> = {
    'http_req_failed{phase:measure,kind:api}': [`rate<${slo.httpFailureRate}`],
    'checks{phase:measure}':['rate==1'],
    'auth_failures{phase:measure}':['count==0'],
    'harness_errors{phase:measure}':['count==0'],
    'data_exhausted{phase:measure}':['count==0'],
  };
  if (workload !== 'smoke') gates['dropped_iterations{phase:measure}'] = ['count==0'];
  for (const {name} of suite.journeys) {
    const filter = `{phase:measure,journey:${name}}`;
    gates[`journey_started${filter}`] = [`count>=${minimum}`];
    gates[`journey_completed${filter}`] = [`count>=${minimum}`];
    gates[`journey_failed${filter}`] = [`rate<${slo.journeyFailureRate}`];
    // Smoke verifies wiring; a handful of samples cannot substantiate a tail-latency SLO.
    if (workload !== 'smoke') gates[`journey_duration${filter}`] =
      [`p(95)<${slo.journeyP95Ms}`,`p(99)<${slo.journeyP99Ms}`];
  }
  for (const endpoint of suite.endpoints) {
    const filter = `{phase:measure,endpoint:${endpoint}}`;
    gates[`http_reqs${filter}`] = [`count>=${minimum}`];
    if (workload !== 'smoke') gates[`http_req_duration${filter}`] =
      [`p(95)<${slo.endpointP95Ms}`,`p(99)<${slo.endpointP99Ms}`];
  }
  return gates;
}
