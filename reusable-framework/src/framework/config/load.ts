import { buildConfig } from './validation.ts';
import type { TargetConfig } from './types.ts';
const target = __ENV.TARGET_ENV ?? 'local';
if (!['local','staging','prod-canary'].includes(target)) throw new Error('Unknown TARGET_ENV');
// Files and metrics are initialized in k6 init context, never inside an iteration.
const raw = JSON.parse(open(import.meta.resolve(`../../../config/environments/${target}.json`))) as TargetConfig;
export const config = buildConfig(raw, __ENV);
