import http from 'k6/http';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { config } from '../../framework/config/load.ts';
import { createWorkload } from '../../framework/config/workloads.ts';
import { createThresholds } from '../../framework/config/thresholds.ts';
import { textLines } from '../../framework/data/parsers.ts';
import { SharedDataset } from '../../framework/data/SharedDataset.ts';
import { businessKey } from '../../framework/data/allocation.ts';
import { type User, isUser } from './services/models.ts';
import { browseFlow, checkoutFlow } from './composition.ts';
import { runJourney } from '../../framework/adapters/k6/runJourney.ts';
import { writeSummary, type Summary } from '../../framework/reporting/summary.ts';
import { suite } from './definition.ts';
import { validateSlo } from '../../framework/config/validation.ts';
import type { Slo } from '../../framework/config/types.ts';
const slo = validateSlo(JSON.parse(open(import.meta.resolve('../../../config/suites/commerce.slo.json'))) as Slo);
const thresholds = createThresholds(slo,config.workload,suite);
export function handleSummary(data: Summary): Record<string,string> { return writeSummary(data,config,suite,thresholds); }
const users = new SharedDataset<User>('users',import.meta.resolve('../../../data/commerce/users.json'),isUser);
const terms = new SharedDataset<string>('terms',import.meta.resolve('../../../data/commerce/search-terms.txt'),
  (v): v is string => typeof v === 'string' && !!v,textLines);
export const options: Options = {
  scenarios:createWorkload(config,suite), thresholds,
  // Static names and no raw URL/error text tags. Do not add orderId/userId/traceId here.
  systemTags:['status','method','name','group','check','error_code','scenario','expected_response'],
  tags:{suite:suite.name,environment:config.name,run_id:config.runId,shard:config.shardId},
  summaryTrendStats:['avg','med','p(95)','p(99)','max','count'],
  discardResponseBodies:true, setupTimeout:'10s', teardownTimeout:'10s',
};
export function setup(): void {
  // Health is control-plane traffic, excluded from the measurement thresholds.
  const res = http.get(`${config.baseUrl}/health`,{timeout:'5s',redirects:0,
    tags:{name:'health',endpoint:'health',phase:'control',kind:'control'}});
  if (res.status !== 200) throw new Error('Target health preflight failed');
}
export function browse(): void {
  runJourney(() => browseFlow.run(terms.reusable(exec.scenario.iterationInTest)));
}
export function checkout(): void {
  runJourney(() => {
    const i = exec.scenario.iterationInTest;
    checkoutFlow.run(users.reusable(i),businessKey(config.runId,config.shardId,exec.scenario.name,i));
  });
}
// Server-side TTL cleans demo orders. A real target needs a run-scoped cleanup job with credentials.
// teardown is deliberately not treated as a guaranteed cleanup mechanism.
