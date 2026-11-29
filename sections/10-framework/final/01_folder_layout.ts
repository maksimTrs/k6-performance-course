// Folder layout: tests, flows, clients, data, config
// Run:  k6 run 01_folder_layout.ts
// The framework itself is in /framework. This file is a NEW test added to it,
// so you can see what each folder gives you.
//
//   framework/
//     config/    where the apps live, how much load, what passes     (no test logic)
//     clients/   one typed method per API endpoint                   (send and return, nothing else)
//     flows/     user journeys: steps in order, checks, think time   (no URLs, no options)
//     data/      test data, loaded once and shared                   (no requests)
//     lib/       small helpers used by flows                         (checks, pacing)
//     tests/     options + which flow to run                         (short on purpose)

// ---
// A test file imports from the layers BELOW it and from nothing else.
// Note the file extension: k6 needs './x.ts', written out. Node-style
// imports without an extension do not resolve in k6.
// Each import here answers one question:
//   options  -> config     requests -> clients
//   data     -> data       checks and waiting -> lib
import { buildOptions } from '../../../framework/config/options.ts';
import { QuickPizzaClient } from '../../../framework/clients/quickpizza.ts';
import { newPizzaUser, randomRestrictions } from '../../../framework/data/index.ts';
import { expectOk } from '../../../framework/lib/checks.ts';
import { think } from '../../../framework/lib/pacing.ts';

// ---
// CONFIG layer. One call builds the whole options object: the load profile
// (smoke unless you pass -e PROFILE=...), the shared thresholds and the run tags.
// There is no vus, no duration and no threshold number in this file.
// When the team changes "p95 under 500 ms" to 400, they edit ONE file, not forty tests.
export const options = buildOptions({ name: 'vegetarian_pizza' });

// ---
// FLOW layer. A flow is a user journey written with client methods.
// It is the only place that knows the ORDER of steps. In the framework this
// function would live in flows/, so several tests can reuse it; it is here
// so you can see it next to the test that runs it.
// One client per iteration: the client keeps this user's login token.
function orderVegetarianPizza(): void {
  const pizza = new QuickPizzaClient();
  const user = newPizzaUser();

  // ---
  // CLIENT layer + DATA layer. No URL, no header, no JSON.stringify here:
  // the client knows how to talk to the API, the data module knows how to
  // make a user nobody else has.
  // expectOk checks the status and returns the parsed body, or null.
  // "if nothing came back, stop" keeps one failure from causing five more.
  if (!expectOk(pizza.register(user), 'register', 201)) return;
  if (!expectOk(pizza.login(user), 'login')) return;
  think();

  // ---
  // The request body comes from data/, then we force the one field this
  // journey is about. The answer is typed, so the editor completes
  // `.pizza.ingredients` and the editor marks a typo before the test runs.
  const wish = { ...randomRestrictions(), mustBeVegetarian: true };
  const recommendation = expectOk(pizza.recommendPizza(wish), 'recommend pizza');
  if (!recommendation) return;

  const allVegetarian = recommendation.pizza.ingredients.every((i) => i.vegetarian);
  if (!allVegetarian) console.error(`pizza ${recommendation.pizza.id} is not vegetarian`);
  think();
}

// ---
// TEST layer. This is all a test file should be: options, and which flow.
// The mistake to avoid is the 400-line script where URLs, data, checks,
// load numbers and thresholds are mixed. It works for one test.
// With ten tests you copy it ten times, and then fix every bug ten times.
export default function (): void {
  orderVegetarianPizza();
}
