import type { SuiteDefinition } from '../../framework/config/types.ts';
export const suite: SuiteDefinition = {
  name:'commerce',
  journeys:[{name:'browse',exec:'browse',weight:0.7},{name:'checkout',exec:'checkout',weight:0.3}],
  endpoints:['search_catalog','create_order','get_order'],
};
