// The SlowShop services and flows, against a fake phone line that answers like SlowShop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CartService } from '../src/suites/slowshop/services/CartService.ts';
import { OrderService } from '../src/suites/slowshop/services/OrderService.ts';
import { CatalogService } from '../src/suites/slowshop/services/CatalogService.ts';
import { CheckoutFlow } from '../src/suites/slowshop/flows/CheckoutFlow.ts';
import type { HttpRequest, HttpResponse } from '../src/framework/http/HttpTransport.ts';

const json = (status: number, body: unknown): HttpResponse => ({ status, body: JSON.stringify(body), durationMs: 1 });

test('checkout adds, orders, and reads back the same order', () => {
  const seen: HttpRequest[] = [];
  const fake = { send(req: HttpRequest) {
    seen.push(req);
    if (req.endpoint === 'add_to_cart') return json(201, { items: [{ productId: 42, qty: 1 }], total: 284.01 });
    if (req.endpoint === 'create_order') return json(201, { id: 7, status: 'PAID', total: 284.01 });
    return json(200, { id: 7, status: 'PAID', total: 284.01, items: [{ productId: 42, qty: 1 }] });
  } };
  new CheckoutFlow(new CartService(fake, 'http://shop'), new OrderService(fake, 'http://shop')).run(42);
  assert.deepEqual(seen.map((r) => r.endpoint), ['add_to_cart', 'create_order', 'get_order']);
  assert.equal(seen[2]?.url, 'http://shop/api/orders/7');
});

test('an empty cart (400) fails the order contract', () => {
  const orders = new OrderService({ send: () => json(400, { status: 400, error: 'cart is empty' }) }, 'http://shop');
  assert.throws(() => orders.create(), /create_order_contract/);
});

test('status 200 with the wrong product inside still fails', () => {
  const orders = new OrderService({ send: () => json(200, { id: 7, status: 'PAID', items: [{ productId: 99 }] }) }, 'http://shop');
  assert.throws(() => orders.verify(7, 42), /get_order_contract/);
});

test('a product list from the wrong category fails', () => {
  const catalog = new CatalogService({ send: () => json(200, { items: [{ id: 1, name: 'x', price: 5, category: 'home' }] }) }, 'http://shop');
  assert.throws(() => catalog.list('audio', 1), /list_products_contract/);
});
