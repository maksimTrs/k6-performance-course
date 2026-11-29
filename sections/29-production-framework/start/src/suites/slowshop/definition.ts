// SlowShop's suite card: which journeys, how often, which endpoints.
// This is the ONLY place the traffic mix is written down.
import type { SuiteDefinition } from '../../framework/config/types.ts';

export const suite: SuiteDefinition = {
  name: 'slowshop',
  journeys: [
    { name: 'browse', exec: 'browse', weight: 0.7 },
    { name: 'checkout', exec: 'checkout', weight: 0.3 },
  ],
  endpoints: ['list_products', 'get_product', 'add_to_cart', 'create_order', 'get_order'],
};
