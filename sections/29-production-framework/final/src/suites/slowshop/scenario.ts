// The k6 entry point of the SlowShop suite. k6 runs this file; it only wires
// the pieces together: settings, data, workload, gates, and one function per journey.
import http from 'k6/http';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';
import { loadSlo } from '../../framework/config/load.ts';
import { createWorkload } from '../../framework/config/workloads.ts';
import { createThresholds } from '../../framework/config/thresholds.ts';
import { SharedDataset } from '../../framework/data/SharedDataset.ts';
import { reusableIndex } from '../../framework/data/allocation.ts';
import { textLines } from '../../framework/data/parsers.ts';
import { runJourney } from '../../framework/k6/runJourney.ts';
import { writeSummary, type Summary } from '../../framework/reporting/summary.ts';
import { browseFlow, checkoutFlow, config, useAccount } from './composition.ts';
import { suite } from './definition.ts';
import { isShopUser, type ShopUser } from './services/models.ts';

// --- keep
// The promises (SLO file) become the gates.
const slo = loadSlo('slowshop');
const thresholds = createThresholds(slo, config.workload, suite);

// --- keep
// Test data. Categories are shared and read-only. Users are exclusive: one
// account per VU, because each account has its own cart.
const categories = new SharedDataset<string>('categories', import.meta.resolve('../../../data/slowshop/categories.txt'),
  (v): v is string => typeof v === 'string' && v.length > 0, textLines);
const users = new SharedDataset<ShopUser>('users', import.meta.resolve('../../../data/slowshop/users.json'), isShopUser);

// --- keep
// The k6 options: scenarios from the traffic mix, gates from the SLO, and tags
// that stay small. No url tag: the endpoint name is the only request label.
export const options: Options = {
  scenarios: createWorkload(config, suite),
  thresholds,
  systemTags: ['status', 'method', 'name', 'group', 'check', 'error_code', 'scenario', 'expected_response'],
  tags: { suite: suite.name, environment: config.target, run_id: config.runId, shard: config.shardId },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max', 'count'],
};

// --- keep
// Before any load: is the shop up? Health is control traffic, never measured.
export function setup(): void {
  const res = http.get(`${config.baseUrl}/health`, { timeout: '5s', tags: { name: 'health', endpoint: 'health', kind: 'control', phase: 'control' } });
  if (res.status !== 200) throw new Error(`SlowShop health check failed: ${res.status}`);
  console.info(`suite slowshop -> ${config.target} ${config.baseUrl}, ${config.workload}, rate ${config.rate}/s, run ${config.runId}`);
}

// --- keep
// One function per journey. Each one asks the data for its inputs and hands
// the work to runJourney, which measures it.
export function browse(): void {
  const n = exec.scenario.iterationInTest;
  runJourney('browse', slo.journeyP95Ms, () =>
    browseFlow.run(categories.reusable(n), 1 + reusableIndex(n, 50), n));
}

export function checkout(): void {
  const n = exec.scenario.iterationInTest;
  runJourney('checkout', slo.journeyP95Ms, () => {
    useAccount(users.unique(exec.vu.idInTest - 1).email);
    checkoutFlow.run(1 + reusableIndex(n * 7919, 10000));
  });
}

// --- keep
// At the end: the normal k6 summary on screen, plus our files in the result folder.
export function handleSummary(data: Summary): Record<string, string> {
  const files = writeSummary(data, config, suite, thresholds);
  return { ...files, stdout: textSummary(data, { indent: ' ', enableColors: true }) + files.stdout };
}
