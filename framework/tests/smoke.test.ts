// Smoke test for whichever app you name:  k6 run -e APP=quickpizza tests/smoke.test.ts
// A test file is short on purpose: options + which flow. Everything else is shared.

import { buildOptions } from '../config/options.ts';
import { pizzaSmoke } from '../flows/pizza.flow.ts';
import { shopSmoke } from '../flows/shop.flow.ts';

const app = __ENV.APP || 'quickpizza';

export const options = buildOptions({ name: `smoke_${app}` });

export default function (): void {
  if (app === 'slowshop') shopSmoke();
  else pizzaSmoke();
}
