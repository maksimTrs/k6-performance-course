// QuickPizza's two counters, in one small service: ask for a pizza, rate a pizza.
import { type HttpTransport, isObject, parseJson } from '../../../framework/http/HttpTransport.ts';
import { ContractError } from '../../../framework/errors.ts';

export class PizzaService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}

  // ---
  // A recommendation must name a pizza with ingredients, and respect our wish:
  // ask for vegetarian, and a meat pizza is a broken promise, even with status 200.


  // ---
  // A rating is created (201) and comes back with the stars we sent.
