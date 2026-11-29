// TypeScript scripts with no build step
// Run:  k6 run 10_typescript.ts
// No tsc, no webpack, no config. k6 reads .ts files directly.

// --- keep
// Imports, settings and helpers. They are already in the start file.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Options } from 'k6/options';

const BASE_URL: string = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// Why TypeScript for a load test: the editor knows the shape of your data.
// A typo in an option name or a response field is underlined while you
// type, instead of showing up as "undefined" in the middle of a run.
// Type the options with the Options type from k6/options. Try writing
// "durration" here and watch the editor complain.
export const options: Options = {
  vus: 2,
  duration: '5s',
  thresholds: {
    checks: ['rate>0.99'],
  },
};

// ---
// Describe the API's data with interfaces. These come from the OpenAPI
// file. Note "ID" in capitals for doughs and ingredients: the interface
// documents that oddity once, and autocomplete remembers it for you.
interface Dough {
  ID: number;
  name: string;
  caloriesPerSlice: number;
}

interface Ingredient extends Dough {
  vegetarian: boolean;
}

interface PizzaRecommendation {
  pizza: { id: number; name: string; dough: Dough; ingredients: Ingredient[]; tool: string };
  calories: number;
  vegetarian: boolean;
}

// ---
// The request body gets a type too. Every field is optional in the API,
// which is what the question marks say.
interface Restrictions {
  maxCaloriesPerSlice?: number;
  mustBeVegetarian?: boolean;
  excludedIngredients?: string[];
  excludedTools?: string[];
  maxNumberOfToppings?: number;
  minNumberOfToppings?: number;
}

// ---
// A typed helper. The return type tells every caller what comes back.
// res.json() returns a loose JSON type, so we tell TypeScript what we
// expect with "as unknown as". That is a promise, not a check: the real
// check on the data is still the k6 check() below.
function orderPizza(restrictions: Restrictions): PizzaRecommendation | null {
  const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(restrictions), {
    headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' },
  });
  const ok = check(res, { 'status is 200': (r) => r.status === 200 });
  return ok ? (res.json() as unknown as PizzaRecommendation) : null;
}

// ---
// Use it. Type "reco.pizza." and the editor lists id, name, dough,
// ingredients and tool.
export default function (): void {
  const reco = orderPizza({ mustBeVegetarian: true, maxNumberOfToppings: 3 });
  if (reco) {
    check(reco, {
      'pizza is vegetarian': (p) => p.vegetarian === true,
      'pizza has a name': (p) => p.pizza.name.length > 0,
    });
  }
  sleep(1);
}

// ---
// The trap: k6 REMOVES the types and runs the JavaScript. It does not
// type-check. A type error does not stop "k6 run". Type errors are caught
// by your editor, or in CI with:  npx tsc --noEmit
// (that needs the @types/k6 package and a tsconfig.json, both set up in
// the installation section).
