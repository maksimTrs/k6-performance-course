// A user journey on QuickPizza: sign up, log in, ask for a pizza, rate it.
// A flow is the ONLY layer that knows the order of steps, checks them and adds think time.

import { group } from 'k6';
import { QuickPizzaClient } from '../clients/quickpizza.ts';
import { newPizzaUser, randomRestrictions } from '../data/index.ts';
import { expectOk } from '../lib/checks.ts';
import { think } from '../lib/pacing.ts';

export function orderAndRatePizza(): void {
  // One client per iteration: it holds this user's token.
  const pizza = new QuickPizzaClient();
  const user = newPizzaUser();

  group('sign up and log in', () => {
    if (!expectOk(pizza.register(user), 'register', 201)) return;
    expectOk(pizza.login(user), 'login');
  });
  think();

  group('order and rate', () => {
    const recommendation = expectOk(pizza.recommendPizza(randomRestrictions()), 'recommend pizza');
    // No pizza means there is nothing to rate. Stop this iteration instead of sending a broken request.
    if (!recommendation) return;
    think();
    expectOk(pizza.rate({ pizza_id: recommendation.pizza.id, stars: 5 }), 'rate pizza', 201);
  });
  think();
}

/** The smallest possible journey, for smoke runs: is it up, and does one pizza come back? */
export function pizzaSmoke(): void {
  const pizza = new QuickPizzaClient();
  const user = newPizzaUser();
  if (!expectOk(pizza.register(user), 'register', 201)) return;
  if (!expectOk(pizza.login(user), 'login')) return;
  expectOk(pizza.recommendPizza(), 'recommend pizza');
  think();
}
