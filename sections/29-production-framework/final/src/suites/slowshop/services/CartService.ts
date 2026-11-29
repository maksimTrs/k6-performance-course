// The cart counter: put one product in the logged-in user's cart.
import { type HttpTransport, isObject, parseJson } from '../../../framework/http/HttpTransport.ts';
import { ContractError } from '../../../framework/errors.ts';

export class CartService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}

  // --- keep
  // POST the product id and a quantity. SlowShop answers 201 with the whole cart:
  // the product we added must be in it.
  add(productId: number, qty = 1): void {
    const res = this.client.send({
      method: 'POST', url: `${this.baseUrl}/api/cart/items`, endpoint: 'add_to_cart', kind: 'api',
      expectedStatus: 201, body: JSON.stringify({ productId, qty }),
    });
    const json = parseJson(res.body);
    if (res.status !== 201 || !isObject(json) || !Array.isArray(json.items) ||
        !json.items.some((i) => isObject(i) && i.productId === productId))
      throw new ContractError('add_to_cart_contract');
  }
}
