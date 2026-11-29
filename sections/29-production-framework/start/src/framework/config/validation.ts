// The pre-flight checklist. Every setting is checked once, before the first
// request. A wrong setting stops the run with a clear message, not half way
// through a load test.
import type { RunConfig, Slo, TargetConfig, Workload } from './types.ts';

const WORKLOADS: ReadonlyArray<Workload> = ['smoke', 'load', 'stress', 'spike', 'soak'];

// --- keep
// Small helpers: a whole positive number, and the "origin" (scheme + host + port) of a URL.
export function integer(value: string | undefined, fallback: number, key: string): number {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`${key} must be a positive whole number`);
  return n;
}
export function origin(url: string): string {
  const match = /^(https?:\/\/[^/?#@]+)(?:\/[^?#]*)?$/.exec(url);
  if (!match) throw new Error(`Not an http(s) address: ${url}`);
  return match[1]!;
}

export function buildConfig(raw: TargetConfig, app: string, env: Record<string, string | undefined>): RunConfig {
  // ---
  // 1. The environment file itself must be complete. JSON has no types at run
  //    time, so we check the shape ourselves.


  // ---
  // 2. The profile must be one we know. A typo never silently becomes "smoke".


  // ---
  // 3. Where are we sending load? Only to hosts on the approved list.
  //    TARGET_URL may override the file, but never to a host that is not approved.


  // ---
  // 4. How much load? Whole numbers only, and never above the environment's budget.
  //    Production gets a tiny default, and only a smoke run, and only when asked for.


  // ---
  // 5. A run id names this run everywhere: result folder, tags, request headers.
  //    Then freeze the result, so no code can change a setting later.


// --- keep
// Secrets never live in a file: they come from the environment, and a missing
// one stops the run. The value is never printed.
export function requireSecret(env: Record<string, string | undefined>, key: string): string {
  const value = env[key];
  if (!value) throw new Error(`Missing secret ${key}: set it in the environment, never in a file`);
  return value;
}

// --- keep
// The SLO file is checked the same way: every number positive, rates below one.
export function validateSlo(slo: Slo): Slo {
  for (const [key, value] of Object.entries(slo))
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) throw new Error(`Invalid SLO: ${key}`);
  if (slo.httpFailureRate >= 1 || slo.journeyFailureRate >= 1 || !Number.isInteger(slo.minimumSamples))
    throw new Error('Invalid SLO rate or minimumSamples');
  return Object.freeze({ ...slo });
}
