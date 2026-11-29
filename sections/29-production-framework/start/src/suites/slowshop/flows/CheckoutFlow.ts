// A customer's visit to buy: put a product in the cart, place the order, and
// check the order really contains it. Logging in happens behind the scenes,
// in the badge clip, the first time this VU needs it.
import type { CartService } from '../services/CartService.ts';
import type { OrderService } from '../services/OrderService.ts';

export class CheckoutFlow {
  constructor(private readonly cart: CartService, private readonly orders: OrderService) {}

  // ---
  // Three steps, always in this order. The services are handed in from outside,
  // so a unit test can hand in services that talk to a fake phone line.
