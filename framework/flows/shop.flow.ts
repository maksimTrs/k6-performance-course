// User journeys on SlowShop. Two of them, because real traffic is mostly browsing and a little buying.

import { group } from 'k6';
import { SlowShopClient } from '../clients/slowshop.ts';
import { randomProductId, shopUserForVu } from '../data/index.ts';
import { expectOk } from '../lib/checks.ts';
import { think } from '../lib/pacing.ts';

/** Look at a product list page, then open one product from it. No login. */
export function browse(): void {
  const shop = new SlowShopClient();

  group('browse', () => {
    const page = expectOk(shop.products({ page: 1, size: 20 }), 'list products');
    think();
    // Open a product that the list really returned (correlation), not a made-up id.
    const id = page?.items.length ? page.items[0].id : randomProductId();
    expectOk(shop.product(id), 'open product');
  });
  think();
}

/** Log in, put one product in the cart, check out, read the order back. */
export function buy(): void {
  const shop = new SlowShopClient();

  group('log in', () => {
    expectOk(shop.login(shopUserForVu()), 'login');
  });
  think();

  group('cart and checkout', () => {
    const cart = expectOk(
      shop.addToCart({ productId: randomProductId(), qty: 1 }),
      'add to cart',
      201,
    );
    if (!cart) return;
    think();
    const order = expectOk(shop.checkout(), 'checkout', 201);
    if (!order) return;
    expectOk(shop.order(order.id), 'read order');
  });
  think();
}

export function shopSmoke(): void {
  const shop = new SlowShopClient();
  expectOk(shop.health(), 'health');
  expectOk(shop.products({ page: 1, size: 5 }), 'list products');
  // Even a smoke test waits like a user. Without this, two VUs send hundreds of requests a second.
  think();
}
