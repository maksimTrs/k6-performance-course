// The k6 entry point of the QuickPizza suite. Compare it with SlowShop's: the
// shape is the same, because the framework does the heavy lifting.
import http from 'k6/http';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';
import { loadSlo } from '../../framework/config/load.ts';
import { createWorkload } from '../../framework/config/workloads.ts';
import { createThresholds } from '../../framework/config/thresholds.ts';
import { runJourney } from '../../framework/k6/runJourney.ts';
import { writeSummary, type Summary } from '../../framework/reporting/summary.ts';
import { config, rateFlow, recommendFlow } from './composition.ts';
import { suite } from './definition.ts';

// --- keep
// Promises, gates and options: three lines, all from the framework.
const slo = loadSlo('quickpizza');
const thresholds = createThresholds(slo, config.workload, suite);
export const options: Options = {
  scenarios: createWorkload(config, suite),
  thresholds,
  systemTags: ['status', 'method', 'name', 'group', 'check', 'error_code', 'scenario', 'expected_response'],
  tags: { suite: suite.name, environment: config.target, run_id: config.runId, shard: config.shardId },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max', 'count'],
};

// --- keep
// Pre-flight: QuickPizza answers /ready.
export function setup(): void {
  const res = http.get(`${config.baseUrl}/ready`, { timeout: '5s', tags: { name: 'ready', endpoint: 'ready', kind: 'control', phase: 'control' } });
  if (res.status !== 200) throw new Error(`QuickPizza is not ready: ${res.status}`);
  console.info(`suite quickpizza -> ${config.target} ${config.baseUrl}, ${config.workload}, rate ${config.rate}/s, run ${config.runId}`);
}

// --- keep
// The two journeys. Every other iteration asks for a vegetarian pizza.
export function recommend(): void {
  const n = exec.scenario.iterationInTest;
  runJourney('recommend', slo.journeyP95Ms, () => recommendFlow.run(n % 2 === 0));
}
export function rate(): void {
  const n = exec.scenario.iterationInTest;
  runJourney('rate', slo.journeyP95Ms, () => rateFlow.run(1 + (n % 5)));
}

export function handleSummary(data: Summary): Record<string, string> {
  const files = writeSummary(data, config, suite, thresholds);
  return { ...files, stdout: textSummary(data, { indent: ' ', enableColors: true }) + files.stdout };
}
