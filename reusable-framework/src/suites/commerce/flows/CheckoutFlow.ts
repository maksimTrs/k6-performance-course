import type { OrderService } from '../services/OrderService.ts';
import { type User, orderPayload } from '../services/models.ts';
// Stateless orchestration; dependencies are injected, not constructed here.
export class CheckoutFlow {
  constructor(private readonly orders: OrderService) {}
  run(user: User, key: string): void {
    const orderId = this.orders.create(orderPayload(user),key);
    this.orders.verify(orderId,user.userId);
  }
}
