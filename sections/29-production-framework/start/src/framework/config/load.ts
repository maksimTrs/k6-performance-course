// Reads the environment file and the SLO file in k6's init stage (files can
// only be opened there), then hands them to the checklist.
import { buildConfig, validateSlo } from './validation.ts';
import type { RunConfig, Slo, TargetConfig } from './types.ts';

const TARGETS = ['local', 'staging'];

export function loadRunConfig(app: string): RunConfig {
  const target = __ENV.TARGET_ENV ?? 'local';
  if (!TARGETS.includes(target)) throw new Error(`Unknown TARGET_ENV "${target}". Known: ${TARGETS.join(', ')}`);
  const raw = JSON.parse(open(import.meta.resolve(`../../../config/environments/${target}.json`))) as TargetConfig;
  return buildConfig(raw, app, __ENV);
}

export function loadSlo(app: string): Slo {
  return validateSlo(JSON.parse(open(import.meta.resolve(`../../../config/slo/${app}.json`))) as Slo);
}
