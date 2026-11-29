// QuickPizza's suite card. A different app, the same three questions:
// which journeys, how often, which endpoints.
import type { SuiteDefinition } from '../../framework/config/types.ts';

// ---
// Two journeys: most visitors only ask for a pizza; one in five also rates it.
export const suite: SuiteDefinition = {
  name: 'quickpizza',
  journeys: [
    { name: 'recommend', exec: 'recommend', weight: 0.8 },
    { name: 'rate', exec: 'rate', weight: 0.2 },
  ],
  endpoints: ['recommend_pizza', 'rate_pizza'],
};
