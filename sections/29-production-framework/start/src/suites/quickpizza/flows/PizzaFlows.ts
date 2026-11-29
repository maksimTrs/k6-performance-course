// Two customer visits: just ask for a pizza; or ask, then rate it.
import type { PizzaService } from '../services/PizzaService.ts';

export class RecommendFlow {
  constructor(private readonly pizzas: PizzaService) {}
  run(vegetarian: boolean): void { this.pizzas.recommend(vegetarian); }
}

export class RateFlow {
  constructor(private readonly pizzas: PizzaService) {}
  run(stars: number): void { this.pizzas.rate(this.pizzas.recommend(false), stars); }
}
