// Turns "70 percent browse, 30 percent checkout at ten journeys a second" into
// k6 scenarios. Every profile, smoke to soak, is built here, in one place.
import type { Options, Scenario } from 'k6/options';
import type { RunConfig, SuiteDefinition } from './types.ts';

export function createWorkload(c: RunConfig, suite: SuiteDefinition): NonNullable<Options['scenarios']> {
  // ---
  // The mix must make sense: weights add up to one, names are unique, and the
  // VU budget of the environment is respected.
  if (!suite.journeys.length || Math.abs(suite.journeys.reduce((n, j) => n + j.weight, 0) - 1) > 0.000001)
    throw new Error('Journey weights must add up to 1');
  if (new Set(suite.journeys.map((j) => j.name)).size !== suite.journeys.length)
    throw new Error('Journey names must be unique');
  if (c.workload !== 'smoke' && c.vus * suite.journeys.length > c.maxVUs) throw new Error('Suite VU budget exceeded');

  const scenarios: Record<string, Scenario> = {};
  let allocated = 0;
  for (const [index, journey] of suite.journeys.entries()) {
    const { name, exec, weight } = journey;
    // ---
    // Split the total rate. Each journey gets its share rounded down; the last
    // one gets whatever is left, so the shares always add up to RATE exactly.
    const rate = index === suite.journeys.length - 1 ? c.rate - allocated : Math.floor(c.rate * weight);
    allocated += rate;
    if (c.workload !== 'smoke' && rate < 1) throw new Error('Increase RATE: every journey needs at least one start per second');
    const tags = { journey: name, phase: 'measure' };

    // ---
    // Smoke: does the wiring work? One VU walks each journey four times.
    if (c.workload === 'smoke') {
      scenarios[name] = { executor: 'shared-iterations', exec, vus: 1, iterations: 4, maxDuration: '30s', gracefulStop: '5s', tags };
      continue;
    }

    // ---
    // Every other profile starts with a separate warm-up: ten seconds rising to
    // the journey's rate, tagged phase "warmup", so cold-start times never mix
    // with the measurement. Measurement starts at fifteen seconds.
    scenarios[`${name}_warmup`] = {
      executor: 'ramping-arrival-rate', exec, startRate: 1, timeUnit: '1s', preAllocatedVUs: c.vus,
      stages: [{ duration: '10s', target: rate }], gracefulStop: '5s', tags: { journey: name, phase: 'warmup' },
    };
    const common = { exec, startTime: '15s', timeUnit: '1s', preAllocatedVUs: c.vus, gracefulStop: '10s', tags };

    // ---
    // Load and soak: a steady arrival rate (thirty seconds, or two hours).
    // Stress climbs to three times the rate; spike jumps to five times, then drops.
    if (c.workload === 'load' || c.workload === 'soak') {
      scenarios[name] = { ...common, executor: 'constant-arrival-rate', rate, duration: c.workload === 'soak' ? '2h' : '30s' };
    } else {
      const stages = c.workload === 'stress'
        ? [{ target: rate, duration: '30s' }, { target: rate * 2, duration: '30s' }, { target: rate * 3, duration: '30s' }, { target: 0, duration: '10s' }]
        : [{ target: rate, duration: '15s' }, { target: rate * 5, duration: '2s' }, { target: rate * 5, duration: '15s' }, { target: rate, duration: '10s' }];
      const peakFactor = c.workload === 'stress' ? 3 : 5;
      if (c.rate * peakFactor > c.maxRate) throw new Error('Peak arrival rate is over the environment budget');
      scenarios[name] = { ...common, executor: 'ramping-arrival-rate', startRate: rate, stages };
    }
  }
  return scenarios;
}
