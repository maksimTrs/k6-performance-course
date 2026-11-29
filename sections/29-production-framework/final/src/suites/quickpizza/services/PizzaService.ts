// QuickPizza's two counters, in one small service: ask for a pizza, rate a pizza.
import { type HttpTransport, isObject, parseJson } from '../../../framework/http/HttpTransport.ts';
import { ContractError } from '../../../framework/errors.ts';

export class PizzaService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}

  // ---
  // A recommendation must name a pizza with ingredients, and respect our wish:
  // ask for vegetarian, and a meat pizza is a broken promise, even with status 200.
  recommend(vegetarian: boolean): number {
    const res = this.client.send({
      method: 'POST', url: `${this.baseUrl}/api/pizza`, endpoint: 'recommend_pizza', kind: 'api', expectedStatus: 200,
      body: JSON.stringify({ maxNumberOfToppings: 5, mustBeVegetarian: vegetarian }),
    });
    const json = parseJson(res.body);
    const pizza = isObject(json) ? json.pizza : undefined;
    if (res.status !== 200 || !isObject(json) || !isObject(pizza) || typeof pizza.id !== 'number' ||
        !Array.isArray(pizza.ingredients) || !pizza.ingredients.length || (vegetarian && json.vegetarian !== true))
      throw new ContractError('recommend_pizza_contract');
    return pizza.id;
  }

  // ---
  // A rating is created (201) and comes back with the stars we sent.
  rate(pizzaId: number, stars: number): void {
    const res = this.client.send({
      method: 'POST', url: `${this.baseUrl}/api/ratings`, endpoint: 'rate_pizza', kind: 'api', expectedStatus: 201,
      body: JSON.stringify({ pizza_id: pizzaId, stars }),
    });
    const json = parseJson(res.body);
    if (res.status !== 201 || !isObject(json) || json.pizza_id !== pizzaId || json.stars !== stars)
      throw new ContractError('rate_pizza_contract');
  }
}
