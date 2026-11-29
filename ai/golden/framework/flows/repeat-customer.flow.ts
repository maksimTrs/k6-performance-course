// Golden answer for ai/prompts/09_framework_test.md.
// A repeat customer on QuickPizza: sign up, log in, order three pizzas, rate each, find the ratings.
// Copy to framework/flows/ to run it (see ai/golden/framework/README.md).

import { check, group } from 'k6';
import { QuickPizzaClient } from '../clients/quickpizza.ts';
import { newPizzaUser, randomRestrictions } from '../data/index.ts';
import { expectOk } from '../lib/checks.ts';
import { think } from '../lib/pacing.ts';
import type { NewRating } from '../types/quickpizza.ts';

const PIZZAS_PER_VISIT = 3;

export function repeatCustomer(): void {
  // One client per iteration: it holds this user's token.
  const pizza = new QuickPizzaClient();
  const user = newPizzaUser();

  let loggedIn = false;
  group('sign up and log in', () => {
    if (!expectOk(pizza.register(user), 'register', 201)) return;
    loggedIn = expectOk(pizza.login(user), 'login') !== null;
  });
  // Without a session every later step fails for the same reason. Stop here.
  if (!loggedIn) return;
  think();

  const ratedPizzaIds: number[] = [];
  group('order and rate three pizzas', () => {
    for (let i = 0; i < PIZZAS_PER_VISIT; i++) {
      const recommendation = expectOk(
        pizza.recommendPizza(randomRestrictions()),
        'recommend pizza',
      );
      if (!recommendation) return;
      think();
      // The id comes from the response above, never from a literal.
      const stars = (1 + Math.floor(Math.random() * 5)) as NewRating['stars'];
      const rating = expectOk(
        pizza.rate({ pizza_id: recommendation.pizza.id, stars }),
        'rate pizza',
        201,
      );
      if (rating) ratedPizzaIds.push(recommendation.pizza.id);
      think();
    }
  });

  group('my ratings', () => {
    const list = expectOk(pizza.ratings(), 'list ratings');
    if (!list) return;
    const listed = new Set(list.ratings.map((r) => r.pizza_id));
    check(list, {
      'list ratings: every pizza I rated is there': () =>
        ratedPizzaIds.every((id) => listed.has(id)),
    });
  });
  think();
}
