import type { RunConfig, TargetConfig, Workload, Slo } from './types.ts';
export function integer(value: string | undefined, fallback: number, key: string): number {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`${key} must be a positive integer`);
  return n;
}
export function origin(url: string): string {
  const match = /^(https?:\/\/[^/?#@]+)(?:\/[^?#]*)?$/.exec(url);
  if (!match) throw new Error('Expected an HTTP(S) URL without userinfo, query, or fragment');
  return match[1]!;
}
export function buildConfig(raw: TargetConfig, env: Record<string, string | undefined>): RunConfig {
  if (!raw || typeof raw.name !== 'string' || typeof raw.production !== 'boolean' ||
      typeof raw.baseUrl !== 'string' || typeof raw.tokenUrl !== 'string' || typeof raw.clientId !== 'string')
    throw new Error('Invalid target configuration');
  for (const value of [raw.timeoutMs,raw.maxRate,raw.maxVUs])
    if (!Number.isSafeInteger(value) || value < 1) throw new Error('Invalid target budget');
  const workload = env.WORKLOAD ?? 'smoke';
  if (!['smoke','load','stress','spike','soak'].includes(workload)) throw new Error('Unknown WORKLOAD');
  if (!Array.isArray(raw.allowedOrigins) || !raw.allowedOrigins.length) throw new Error('Missing allowedOrigins');
  const baseUrl = (env.BASE_URL ?? raw.baseUrl).replace(/\/$/, '');
  const tokenUrl = env.TOKEN_URL ?? raw.tokenUrl;
  for (const url of [baseUrl, tokenUrl]) {
    if (!raw.allowedOrigins.includes(origin(url))) throw new Error('Target origin is not allowlisted');
    if (raw.name !== 'local' && !url.startsWith('https://')) throw new Error('Remote targets require HTTPS');
  }
  if (baseUrl !== origin(baseUrl)) throw new Error('baseUrl must be an origin; put API paths in services');
  const rate = integer(env.RATE, raw.production ? 2 : 10, 'RATE');
  const vus = integer(env.PREALLOCATED_VUS, raw.production ? 2 : 20, 'PREALLOCATED_VUS');
  if (rate > raw.maxRate || vus > raw.maxVUs) throw new Error('Target rate or total VU budget exceeded');
  if (raw.production && (env.ALLOW_PRODUCTION !== 'true' || workload !== 'smoke'))
    throw new Error('Production config only permits explicitly enabled smoke runs');
  const authMode = env.AUTH_MODE ?? raw.authMode;
  if (!['oauth2','static','none'].includes(authMode)) throw new Error('Unknown AUTH_MODE');
  const clientSecret = env.CLIENT_SECRET ?? '';
  const staticToken = env.AUTH_TOKEN ?? '';
  if (authMode === 'oauth2' && !clientSecret) throw new Error('CLIENT_SECRET is required');
  if (authMode === 'static' && !staticToken) throw new Error('AUTH_TOKEN is required');
  const runId = env.RUN_ID ?? 'local';
  const shardId = env.SHARD_ID ?? 'local';
  for (const value of [runId,shardId]) if (!/^[a-zA-Z0-9_-]{1,80}$/.test(value)) throw new Error('Invalid run or shard ID');
  return Object.freeze({...raw, baseUrl, tokenUrl, authMode: authMode as RunConfig['authMode'],
    workload: workload as Workload, rate, vus, clientSecret, staticToken,
    clientId: env.CLIENT_ID ?? raw.clientId, runId, shardId, resultDir: env.RESULT_DIR ?? 'results'});
}
export function validateSlo(slo: Slo): Slo {
  for (const [key,value] of Object.entries(slo))
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) throw new Error(`Invalid SLO: ${key}`);
  if (slo.httpFailureRate >= 1 || slo.journeyFailureRate >= 1 || !Number.isInteger(slo.minimumSamples))
    throw new Error('Invalid SLO rate or minimumSamples');
  return Object.freeze(slo);
}
