// TypeScript types for your API
// Run:    k6 run 05_typed_api.ts
// Check:  npx tsc --noEmit        (k6 does NOT check types; this command does)
// The full versions are framework/types/*.ts and framework/clients/*.ts.

// --- keep
// Already in the start file. Not typed on camera.
import http from 'k6/http';
import { check } from 'k6';
import { baseUrl } from '../../../framework/config/environments.ts';

export const options = { vus: 1, iterations: 3, thresholds: { checks: ['rate==1'] } };

// ---
// A type describes the JSON the API sends. Write it from the API
// documentation, then compare it with ONE real answer.
// Here that comparison pays off: the OpenAPI file says "id" for an
// ingredient, the server really sends "ID". The type must say what is true.
interface Ingredient {
  ID: number;
  name: string;
  caloriesPerSlice: number;
  vegetarian: boolean;
}

interface Pizza {
  id: number;
  name: string;
  ingredients: Ingredient[];
  tool: string;
}

interface PizzaRecommendation {
  pizza: Pizza;
  calories: number;
  vegetarian: boolean;
}

// ---
// The request body gets a type too. Every field is optional (the "?")
// because the server has a default for each.
// Now a misspelled field is an error in the editor. Without the type,
// "mustBeVegeterian" is sent, silently ignored by the server, and your
// test measures the wrong thing for weeks.
interface Restrictions {
  maxCaloriesPerSlice?: number;
  mustBeVegetarian?: boolean;
  maxNumberOfToppings?: number;
  minNumberOfToppings?: number;
}

// ---
// One generic helper turns a response into a typed value.
// <T> is "the type the caller expects". The helper returns T or null,
// never throws: res.json() throws on an HTML error page, and a throw
// ends the iteration before any check can report what happened.
function parse<T>(body: unknown, status: number): T | null {
  if (status < 200 || status >= 300 || typeof body !== 'string') return null;
  try {
    return JSON.parse(body) as T;
  } catch {
    return null;
  }
}

// ---
// A typed client method: typed input, typed output. This is the whole
// idea of the clients/ folder. Whoever calls it cannot pass a wrong field
// and gets completion on the answer.
function recommendPizza(restrictions: Restrictions): PizzaRecommendation | null {
  const res = http.post(`${baseUrl('quickpizza')}/api/pizza`, JSON.stringify(restrictions), {
    headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' },
    tags: { name: 'POST /api/pizza' },
  });
  return parse<PizzaRecommendation>(res.body, res.status);
}

// ---
// Use it. "recommendation" may be null, and TypeScript makes us handle
// that before we touch a field. That is the null check people forget in
// plain JavaScript, right before "cannot read property of undefined".
export default function (): void {
  const recommendation = recommendPizza({ mustBeVegetarian: true, maxNumberOfToppings: 4 });
  check(recommendation, { 'got a recommendation': (r) => r !== null });
  if (!recommendation) return;

  check(recommendation.pizza, {
    'every ingredient is vegetarian': (p) => p.ingredients.every((i) => i.vegetarian),
    'ingredients have a numeric ID': (p) => typeof p.ingredients[0].ID === 'number',
  });

  // ---
  // The trap: k6 only REMOVES types, it never checks them. Uncomment the
  // next line and `k6 run` still works; `npx tsc --noEmit` reports it.
  // So type checking belongs in the pre-commit hook and in CI, with the linter.
  // recommendPizza({ mustBeVegeterian: true });
}
