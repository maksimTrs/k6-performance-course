// The order counter: turn the cart into an order, then read the order back.
import { type HttpTransport, isObject, parseJson } from '../../../framework/http/HttpTransport.ts';
import { ContractError } from '../../../framework/errors.ts';
import type { Order } from './models.ts';

export class OrderService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}

  // ---
  // Place the order. A correct answer is 201 with a numeric id, status PAID
  // and a total above zero. An empty cart answers 400, and that is a failure.
  create(): Order {
    const res = this.client.send({
      method: 'POST', url: `${this.baseUrl}/api/orders`, endpoint: 'create_order', kind: 'api',
      expectedStatus: 201, body: '{}',
    });
    const json = parseJson(res.body);
    if (res.status !== 201 || !isObject(json) || typeof json.id !== 'number' || json.status !== 'PAID' ||
        typeof json.total !== 'number' || json.total <= 0)
      throw new ContractError('create_order_contract');
    return json as unknown as Order;
  }

  // ---
  // Read it back: the same id, still PAID, and the product we bought is inside.
  // This catches the bug where "201 Created" was answered but the order is wrong.
  verify(orderId: number, productId: number): void {
    const res = this.client.send({
      method: 'GET', url: `${this.baseUrl}/api/orders/${orderId}`, endpoint: 'get_order', kind: 'api', expectedStatus: 200,
    });
    const json = parseJson(res.body);
    if (res.status !== 200 || !isObject(json) || json.id !== orderId || json.status !== 'PAID' ||
        !Array.isArray(json.items) || !json.items.some((i) => isObject(i) && i.productId === productId))
      throw new ContractError('get_order_contract');
  }
}
