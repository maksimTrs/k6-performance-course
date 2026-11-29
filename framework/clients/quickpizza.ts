// Typed client for QuickPizza. One method per endpoint the tests use.
// The client only SENDS and returns; it never checks and never sleeps. Flows do that.

import { baseUrl } from '../config/environments.ts';
import type {
  Credentials,
  NewRating,
  Pizza,
  PizzaRecommendation,
  Rating,
  RegisteredUser,
  Restrictions,
  TokenReply,
} from '../types/quickpizza.ts';
import { HttpClient, type Reply } from './http.ts';

export class QuickPizzaClient {
  private readonly http = new HttpClient(baseUrl('quickpizza'), 'quickpizza');

  register(user: Credentials): Reply<RegisteredUser> {
    return this.http.post<RegisteredUser>('/api/users', 'POST /api/users', user);
  }

  /** Logs in and remembers the token for every later call on THIS client (one client per VU). */
  login(user: Credentials): Reply<TokenReply> {
    const reply = this.http.post<TokenReply>(
      '/api/users/token/login',
      'POST /api/users/token/login',
      user,
    );
    if (reply.data?.token) this.http.setAuth('Token', reply.data.token);
    return reply;
  }

  recommendPizza(restrictions: Restrictions = {}): Reply<PizzaRecommendation> {
    return this.http.post<PizzaRecommendation>('/api/pizza', 'POST /api/pizza', restrictions);
  }

  getPizza(id: number): Reply<Pizza> {
    return this.http.get<Pizza>(`/api/pizza/${id}`, 'GET /api/pizza/{id}');
  }

  rate(rating: NewRating): Reply<Rating> {
    return this.http.post<Rating>('/api/ratings', 'POST /api/ratings', rating);
  }

  ratings(): Reply<{ ratings: Rating[] }> {
    return this.http.get<{ ratings: Rating[] }>('/api/ratings', 'GET /api/ratings');
  }

  deleteRatings(): Reply<null> {
    return this.http.delete<null>('/api/ratings', 'DELETE /api/ratings');
  }

  ready(): Reply<null> {
    return this.http.get<null>('/ready', 'GET /ready');
  }
}
