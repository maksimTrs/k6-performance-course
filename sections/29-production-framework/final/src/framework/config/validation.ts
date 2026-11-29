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
  if (!raw || typeof raw.name !== 'string' || typeof raw.production !== 'boolean' ||
      typeof raw.apps !== 'object' || !Array.isArray(raw.allowedOrigins) || !raw.allowedOrigins.length)
    throw new Error('Invalid environment file');
  for (const value of [raw.timeoutMs, raw.maxRate, raw.maxVUs])
    if (!Number.isSafeInteger(value) || value < 1) throw new Error('Invalid budget in environment file');

  // ---
  // 2. The profile must be one we know. A typo never silently becomes "smoke".
  const workload = (env.WORKLOAD ?? 'smoke') as Workload;
  if (!WORKLOADS.includes(workload)) throw new Error(`Unknown WORKLOAD "${env.WORKLOAD}". Known: ${WORKLOADS.join(', ')}`);

  // ---
  // 3. Where are we sending load? Only to hosts on the approved list.
  //    TARGET_URL may override the file, but never to a host that is not approved.
  const fromFile = raw.apps[app];
  if (!fromFile) throw new Error(`Environment "${raw.name}" has no address for app "${app}"`);
  const baseUrl = (env.TARGET_URL ?? fromFile).replace(/\/$/, '');
  if (!raw.allowedOrigins.includes(origin(baseUrl))) throw new Error(`Host not on the approved list: ${origin(baseUrl)}`);
  if (raw.name !== 'local' && !baseUrl.startsWith('https://')) throw new Error('Remote targets must use https');

  // ---
  // 4. How much load? Whole numbers only, and never above the environment's budget.
  //    Production gets a tiny default, and only a smoke run, and only when asked for.
  const rate = integer(env.RATE, raw.production ? 2 : 10, 'RATE');
  const vus = integer(env.PREALLOCATED_VUS, raw.production ? 2 : 20, 'PREALLOCATED_VUS');
  if (rate > raw.maxRate || vus > raw.maxVUs) throw new Error(`Over budget: RATE ${rate} (max ${raw.maxRate}), VUs ${vus} (max ${raw.maxVUs})`);
  if (raw.production && (env.ALLOW_PRODUCTION !== 'true' || workload !== 'smoke'))
    throw new Error('Production allows only a smoke run with ALLOW_PRODUCTION=true');

  // ---
  // 5. A run id names this run everywhere: result folder, tags, request headers.
  //    Then freeze the result, so no code can change a setting later.
  const runId = env.RUN_ID ?? 'local';
  const shardId = env.SHARD_ID ?? 'local';
  for (const id of [runId, shardId])
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) throw new Error(`Invalid run or shard id: ${id}`);
  return Object.freeze({
    target: raw.name, production: raw.production, app, baseUrl, timeoutMs: raw.timeoutMs,
    maxRate: raw.maxRate, maxVUs: raw.maxVUs, workload, rate, vus, runId, shardId,
    resultDir: env.RESULT_DIR ?? 'results',
  });
}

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
