// Typed client for SlowShop (the course contract in SPEC.md).
// Same rule as the QuickPizza client: send and return. No checks, no sleeps.

import { baseUrl } from '../config/environments.ts';
import type {
  Cart,
  CartItem,
  FaultName,
  Faults,
  Login,
  NewUser,
  Order,
  Product,
  ProductDetail,
  ProductPage,
  ProductQuery,
  TokenReply,
  User,
} from '../types/slowshop.ts';
import { HttpClient, query, type Reply } from './http.ts';

export class SlowShopClient {
  private readonly http = new HttpClient(baseUrl('slowshop'), 'slowshop');

  // ---- public ----
  health(): Reply<{ status: string }> {
    return this.http.get<{ status: string }>('/health', 'GET /health');
  }

  register(user: NewUser): Reply<User> {
    return this.http.post<User>('/api/users', 'POST /api/users', user);
  }

  /** Logs in and remembers the Bearer token for the cart and order calls. */
  login(login: Login): Reply<TokenReply> {
    const reply = this.http.post<TokenReply>('/api/auth/login', 'POST /api/auth/login', login);
    if (reply.data?.token) this.http.setAuth('Bearer', reply.data.token);
    return reply;
  }

  products(q: ProductQuery = {}): Reply<ProductPage> {
    return this.http.get<ProductPage>(`/api/products${query({ ...q })}`, 'GET /api/products');
  }

  product(id: number): Reply<ProductDetail> {
    return this.http.get<ProductDetail>(`/api/products/${id}`, 'GET /api/products/{id}');
  }

  recommendations(id: number): Reply<Product[]> {
    return this.http.get<Product[]>(
      `/api/products/${id}/recommendations`,
      'GET /api/products/{id}/recommendations',
    );
  }

  topProducts(days: number): Reply<unknown> {
    return this.http.get<unknown>(
      `/api/reports/top-products${query({ days })}`,
      'GET /api/reports/top-products',
    );
  }

  // ---- needs login ----
  addToCart(item: CartItem): Reply<Cart> {
    return this.http.post<Cart>('/api/cart/items', 'POST /api/cart/items', item);
  }

  cart(): Reply<Cart> {
    return this.http.get<Cart>('/api/cart', 'GET /api/cart');
  }

  removeFromCart(productId: number): Reply<null> {
    return this.http.delete<null>(
      `/api/cart/items/${productId}`,
      'DELETE /api/cart/items/{productId}',
    );
  }

  checkout(): Reply<Order> {
    return this.http.post<Order>('/api/orders', 'POST /api/orders');
  }

  order(id: number): Reply<Order> {
    return this.http.get<Order>(`/api/orders/${id}`, 'GET /api/orders/{id}');
  }

  review(productId: number, rating: number, text: string): Reply<unknown> {
    return this.http.post<unknown>(
      `/api/products/${productId}/reviews`,
      'POST /api/products/{id}/reviews',
      { rating, text },
    );
  }

  // ---- admin: fault switches ----
  faults(): Reply<Faults> {
    return this.http.get<Faults>('/admin/faults', 'GET /admin/faults');
  }

  setFault(name: FaultName, enabled: boolean): Reply<unknown> {
    return this.http.put<unknown>(`/admin/faults/${name}`, 'PUT /admin/faults/{name}', {
      enabled,
    });
  }
}
