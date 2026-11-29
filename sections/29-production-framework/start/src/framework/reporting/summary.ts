// What a run leaves behind: the full k6 summary, and a manifest that says
// exactly what was run. No password or token is ever written.
import type { Options } from 'k6/options';
import type { RunConfig, SuiteDefinition } from '../config/types.ts';

interface Metric { values: Record<string, number>; thresholds?: Record<string, { ok: boolean }> }
export interface Summary { metrics: Record<string, Metric>; state?: unknown }

export function writeSummary(data: Summary, config: RunConfig, suite: SuiteDefinition,
  thresholds: NonNullable<Options['thresholds']>): Record<string, string> {
  // --- keep
  // Every threshold that failed, as one line each, for the terminal.
  const failures = Object.entries(data.metrics).flatMap(([metric, value]) =>
    Object.entries(value.thresholds ?? {}).filter(([, gate]) => !gate.ok).map(([rule]) => `${metric}: ${rule}`));
  // --- keep
  // The manifest: an allowlist of fields, written by hand. We never dump the
  // config object, so a secret added to it later can never leak into a file.
  const manifest = {
    schemaVersion: 1, suite: suite.name, journeys: suite.journeys.map((j) => j.name),
    expectedGateMetrics: Object.keys(thresholds), runId: config.runId, shardId: config.shardId,
    target: config.target, baseUrl: config.baseUrl, workload: config.workload, rate: config.rate,
    preallocatedVUsPerJourney: config.vus, recordedAt: new Date().toISOString(), k6Version: '2.4.0',
  };
  return {
    [`${config.resultDir}/summary.json`]: JSON.stringify(data, null, 2),
    [`${config.resultDir}/manifest.json`]: JSON.stringify(manifest, null, 2),
    stdout: `\nThreshold failures: ${failures.length}\n${failures.join('\n')}\nResults: ${config.resultDir}\n`,
  };
}
