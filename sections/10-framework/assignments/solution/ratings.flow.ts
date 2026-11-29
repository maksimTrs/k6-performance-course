// Solution: the "review my ratings" journey. In your framework this file is flows/ratings.flow.ts.

import { group } from 'k6';
import { check } from 'k6';
import { QuickPizzaClient } from '../../../../framework/clients/quickpizza.ts';
import { newPizzaUser } from '../../../../framework/data/index.ts';
import { expectOk, expectStatus } from '../../../../framework/lib/checks.ts';
import { think } from '../../../../framework/lib/pacing.ts';

export function reviewRatings(): void {
  const pizza = new QuickPizzaClient();
  const user = newPizzaUser();

  group('sign up and log in', () => {
    if (!expectOk(pizza.register(user), 'register', 201)) return;
    expectOk(pizza.login(user), 'login');
  });
  think();

  group('rate a pizza', () => {
    const recommendation = expectOk(pizza.recommendPizza(), 'recommend pizza');
    if (!recommendation) return;
    const rated = expectOk(pizza.rate({ pizza_id: recommendation.pizza.id, stars: 4 }), 'rate', 201);
    if (!rated) return;
    think();

    // The check that makes step 5 mean something: the rating really was there before the delete.
    const before = expectOk(pizza.ratings(), 'read ratings');
    check(before, {
      'my rating is in the list': (list) => list !== null && list.ratings.some((r) => r.id === rated.id),
    });
  });
  think();

  group('delete ratings', () => {
    if (!expectStatus(pizza.deleteRatings(), 'delete ratings', 204)) return;
    const after = expectOk(pizza.ratings(), 'read ratings again');
    check(after, { 'list is empty after delete': (list) => list !== null && list.ratings.length === 0 });
  });
  think();
}
