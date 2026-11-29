// SlowShop with a realistic mix: 9 browsers for every buyer.
//   k6 run -e PROFILE=load tests/slowshop.test.ts
// Both scenarios use the SAME profile shape; `buy` gets a tenth of the virtual users.

import type { Options, Scenario } from 'k6/options';
import { buildOptions } from '../config/options.ts';
import { browse, buy } from '../flows/shop.flow.ts';

const base: Options = buildOptions({ name: 'browse', exec: 'browse' });
const browseScenario = (base.scenarios as Record<string, Scenario>).browse;

export const options: Options = {
  ...base,
  scenarios: {
    browse: browseScenario,
    buy: scaleLoad(browseScenario, 0.1, 'buy'),
  },
};

// Copies a scenario with every VU/rate number multiplied, so the ratio lives in one line above.
function scaleLoad(scenario: Scenario, factor: number, exec: string): Scenario {
  const copy = JSON.parse(JSON.stringify(scenario)) as Record<string, unknown>;
  const scale = (n: unknown): number => Math.max(1, Math.round(Number(n) * factor));
  for (const key of ['vus', 'rate', 'startRate', 'preAllocatedVUs', 'maxVUs']) {
    if (typeof copy[key] === 'number') copy[key] = scale(copy[key]);
  }
  if (Array.isArray(copy.stages)) {
    copy.stages = (copy.stages as { duration: string; target: number }[]).map((stage) => ({
      ...stage,
      // A ramp to 0 must stay 0, or the scenario never ramps down.
      target: stage.target === 0 ? 0 : scale(stage.target),
    }));
  }
  copy.exec = exec;
  return copy as unknown as Scenario;
}

export { browse, buy };
