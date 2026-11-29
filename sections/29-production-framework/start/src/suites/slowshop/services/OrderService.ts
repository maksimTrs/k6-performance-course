// The order counter: turn the cart into an order, then read the order back.
import { type HttpTransport, isObject, parseJson } from '../../../framework/http/HttpTransport.ts';
import { ContractError } from '../../../framework/errors.ts';
import type { Order } from './models.ts';

export class OrderService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}

  // ---
  // Place the order. A correct answer is 201 with a numeric id, status PAID
  // and a total above zero. An empty cart answers 400, and that is a failure.


  // ---
  // Read it back: the same id, still PAID, and the product we bought is inside.
  // This catches the bug where "201 Created" was answered but the order is wrong.
