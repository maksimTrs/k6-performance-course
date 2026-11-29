// The gate. Thresholds on speed AND on evidence: a run only passes when the app
// kept its promises and the test really did what it was asked to do.
import type { Options } from 'k6/options';
import type { Slo, SuiteDefinition, Workload } from './types.ts';

export function createThresholds(slo: Slo, workload: Workload, suite: SuiteDefinition): NonNullable<Options['thresholds']> {
  // ---
  // Smoke runs a handful of journeys, so its evidence floor is three, not fifty.

  // ---
  // Run-wide rules, measured on the measure phase only. Few failed business
  // requests; every check passed; no failed logins, no test bugs, no data run out.

  // ---
  // Under load, k6 must never have skipped a planned journey start. A dropped
  // iteration means the test did not deliver the load we claim it did.

  // ---
  // Per journey: enough of them started and finished, few failed, and (not for
  // smoke) the time the customer waited is inside the promise.

  // ---
  // Per endpoint: every endpoint we promised to call was called often enough,
  // and (not for smoke) answered within its promise.
