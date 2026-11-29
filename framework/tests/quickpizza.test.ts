// The QuickPizza journey under any of the six profiles:
//   k6 run -e PROFILE=load tests/quickpizza.test.ts

import { buildOptions } from '../config/options.ts';
import { orderAndRatePizza } from '../flows/pizza.flow.ts';

export const options = buildOptions({
  name: 'quickpizza_order',
  // One extra gate only this test cares about: the pizza endpoint itself.
  thresholds: { 'http_req_duration{name:POST /api/pizza}': ['p(95)<400'] },
});

export default function (): void {
  orderAndRatePizza();
}
