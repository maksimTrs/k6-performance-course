// Golden answer for ai/prompts/09_framework_test.md.
//   k6 run -e PROFILE=smoke tests/repeat-customer.test.ts

import { buildOptions } from '../config/options.ts';
import { repeatCustomer } from '../flows/repeat-customer.flow.ts';

export const options = buildOptions({
  name: 'quickpizza_repeat_customer',
  // The one endpoint this journey leans on three times per visit.
  thresholds: { 'http_req_duration{name:POST /api/pizza}': ['p(95)<400'] },
});

export default function (): void {
  repeatCustomer();
}
