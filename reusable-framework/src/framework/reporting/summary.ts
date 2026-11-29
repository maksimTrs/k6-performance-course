import type { RunConfig, SuiteDefinition } from '../config/types.ts';
interface Metric { values: Record<string,number>; thresholds?: Record<string,{ok:boolean}> }
export interface Summary { metrics: Record<string,Metric>; state?: unknown }
export function writeSummary(data: Summary, config: RunConfig, suite: SuiteDefinition, thresholds: NonNullable<import('k6/options').Options['thresholds']>): Record<string,string> {
  const failures = Object.entries(data.metrics).flatMap(([metric,value]) =>
    Object.entries(value.thresholds ?? {}).filter(([,gate]) => !gate.ok).map(([rule]) => `${metric}: ${rule}`));
  // Explicit allowlist: never serialize configuration objects containing auth secrets.
  const manifest = {schemaVersion:1,expectedGateMetrics:Object.keys(thresholds),suite:suite.name,journeys:suite.journeys.map(j=>j.name),runId:config.runId,shardId:config.shardId,target:config.name,
    workload:config.workload,baseUrl:config.baseUrl,rate:config.rate,preallocatedVUsPerJourney:config.vus,
    recordedAt:new Date().toISOString(),frameworkVersion:'1.0.0',k6Baseline:'1.8.2'};
  return {
    [`${config.resultDir}/summary.json`]:JSON.stringify(data,null,2),
    [`${config.resultDir}/manifest.json`]:JSON.stringify(manifest,null,2),
    stdout:`\nThreshold failures: ${failures.length}\n${failures.join('\n')}\nArtifacts: ${config.resultDir}\n`,
  };
}
