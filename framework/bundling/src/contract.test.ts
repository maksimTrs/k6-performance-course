// A contract test: is the SHAPE of the answer what we typed in types/quickpizza.ts?
// TypeScript types vanish at run time, so they cannot check a real response. zod can,
// and zod is an npm package, so this file is BUNDLED before k6 sees it:
//
//   make run-bundle        (node bundling/build.mjs && k6 run dist/contract.test.js)

import { check } from 'k6';
import { z } from 'zod';
import { QuickPizzaClient } from '../../clients/quickpizza.ts';
import { newPizzaUser } from '../../data/index.ts';

const Ingredient = z.object({
  ID: z.number().int(),
  name: z.string().min(1),
  caloriesPerSlice: z.number().int().nonnegative(),
  vegetarian: z.boolean(),
});

const Recommendation = z.object({
  pizza: z.object({
    id: z.number().int().positive(),
    name: z.string().min(1).max(64),
    dough: z.object({ ID: z.number().int(), name: z.string(), caloriesPerSlice: z.number() }),
    ingredients: z.array(Ingredient).min(1),
    tool: z.string(),
  }),
  calories: z.number().int().positive(),
  vegetarian: z.boolean(),
});

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: { checks: ['rate==1'] },
};

export default function (): void {
  const pizza = new QuickPizzaClient();
  const user = newPizzaUser();
  pizza.register(user);
  pizza.login(user);

  const { res, data } = pizza.recommendPizza({ mustBeVegetarian: true });
  const parsed = Recommendation.safeParse(data);

  check(res, { 'status 200': (r) => r.status === 200 });
  check(parsed, { 'body matches the contract': (p) => p.success });
  if (!parsed.success) {
    // zod says exactly which field is wrong.
    console.error(JSON.stringify(parsed.error.issues));
    return;
  }
  check(parsed.data, {
    'asked vegetarian, got vegetarian': (r) => r.pizza.ingredients.every((i) => i.vegetarian),
  });
}
