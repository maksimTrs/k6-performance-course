import type { Options, Scenario } from 'k6/options';
import type { RunConfig, SuiteDefinition } from './types.ts';
export function createWorkload(c: RunConfig, suite: SuiteDefinition): NonNullable<Options['scenarios']> {
  const scenarios: Record<string, Scenario> = {};
  if (!suite.journeys.length || Math.abs(suite.journeys.reduce((n,j)=>n+j.weight,0)-1) > 0.000001)
    throw new Error('Journey weights must sum to 1');
  if (new Set(suite.journeys.map(j=>j.name)).size !== suite.journeys.length)
    throw new Error('Journey names must be unique');
  if (c.workload !== 'smoke' && c.vus * suite.journeys.length > c.maxVUs) throw new Error('Suite VU budget exceeded');
  if (c.workload === 'smoke' && suite.journeys.length > c.maxVUs) throw new Error('Smoke VU budget exceeded');
  let allocated = 0;
  for (const [index,journey] of suite.journeys.entries()) {
    const {name,exec,weight} = journey;
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name) || name.endsWith('_warmup') || weight <= 0 || !Number.isFinite(weight))
      throw new Error('Invalid journey name or weight');
    const rate = index === suite.journeys.length-1 ? c.rate-allocated : Math.floor(c.rate*weight);
    allocated += rate;
    if (c.workload !== 'smoke' && rate < 1) throw new Error('Increase RATE: every journey needs at least one iteration/second');
    const tags = {journey: name, phase:'measure'};
    if (c.workload === 'smoke') {
      if (c.production) {
        if (suite.journeys.length > c.maxRate || suite.journeys.length > c.maxVUs) throw new Error('Smoke budget exceeded');
        scenarios[name] = {executor:'constant-arrival-rate',exec,rate:1,timeUnit:'1s',
          preAllocatedVUs:1,duration:'4s',gracefulStop:'5s',tags};
        continue;
      }
      scenarios[name] = {executor:'shared-iterations', exec, vus:1, iterations:4,
        maxDuration:'30s', gracefulStop:'5s', tags};
      continue;
    }
    scenarios[`${name}_warmup`] = {executor:'ramping-arrival-rate', exec,
      startRate:1, timeUnit:'1s', preAllocatedVUs:c.vus,
      stages:[{duration:'10s',target:rate}], gracefulStop:'5s', tags:{journey:name,phase:'warmup'}};
    const common = {exec, startTime:'15s', timeUnit:'1s', preAllocatedVUs:c.vus,
      gracefulStop:'10s', tags};
    if (c.workload === 'load' || c.workload === 'soak') {
      scenarios[name] = {...common,executor:'constant-arrival-rate', rate,
        duration: c.workload === 'soak' ? '2h' : '30s'};
    } else {
      const stages = c.workload === 'stress'
        ? [{target:rate,duration:'30s'},{target:rate*2,duration:'30s'},
           {target:rate*3,duration:'30s'},{target:0,duration:'10s'}]
        : [{target:rate,duration:'15s'},{target:rate*5,duration:'2s'},
           {target:rate*5,duration:'15s'},{target:rate,duration:'10s'}];
      const peakFactor = c.workload === 'stress' ? 3 : 5;
      if (c.rate * peakFactor > c.maxRate) throw new Error('Peak arrival rate exceeds target budget');
      scenarios[name] = {...common,executor:'ramping-arrival-rate',startRate:rate,stages};
    }
  }
  return scenarios;
}
