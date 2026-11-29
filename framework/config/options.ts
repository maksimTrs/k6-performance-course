// Builds the k6 `options` object from the three shared pieces:
// the profile (how much load), the thresholds (pass or fail), the tags (who ran what).

import type { Options, Threshold } from 'k6/options';
import { env } from './environments.ts';
import { loadProfile, profileName } from './profiles.ts';
import { thresholdsFor } from './thresholds.ts';

export interface BuildOptions {
  /** Name of the test, used as the scenario name and as a tag. */
  name: string;
  /** Exported function the scenario runs. Defaults to the default export. */
  exec?: string;
  /** Extra thresholds for this test only (for example on one endpoint). */
  thresholds?: Record<string, Threshold[]>;
}

export function buildOptions({ name, exec, thresholds }: BuildOptions): Options {
  return {
    scenarios: { [name]: loadProfile(exec) },
    thresholds: thresholdsFor(profileName, thresholds),
    // These tags land on every metric sample, so a dashboard can filter one run.
    tags: {
      test: name,
      profile: profileName,
      environment: env.name,
      testid: __ENV.TESTID || `${name}-${profileName}-local`,
    },
    // Percentiles the summary prints. p(99) is not there unless you ask.
    summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  };
}
