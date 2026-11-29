// lib/quickpizza-client.js: the API as a class with one method per action.
// The test script talks to this client and never builds a URL itself.

// --- keep
// The request helper does the HTTP work.
import { request, mustSucceed } from './http-helper.js';

// ---
// One client object per virtual user. It remembers the base URL and, after login,
// the token. State that belongs to a user lives in that user's client.
export class QuickPizzaClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.token = null;
  }

  // ---
  // Each method is one business action and returns only what the test needs:
  // not the raw response, the useful value. register answers 201, so we say so.
  register(username, password) {
    const res = request('POST', this.baseUrl, '/api/users', {
      body: { username, password },
      expected: 201,
    });
    return mustSucceed(res, 'register').json('id');
  }

  // ---
  // login stores the token inside the client. Every later call sends it
  // automatically. The test script never touches a header again.
  login(username, password) {
    const res = request('POST', this.baseUrl, '/api/users/token/login', {
      body: { username, password },
    });
    this.token = mustSucceed(res, 'login').json('token');
  }

  orderPizza(restrictions = {}) {
    const res = request('POST', this.baseUrl, '/api/pizza', {
      body: restrictions,
      token: this.token,
    });
    return mustSucceed(res, 'order pizza').json('pizza');
  }

  // ---
  // Paths with an id get a fixed name, so all ratings share one metric series.
  // The URL-grouping fix from the tags lesson now lives in exactly one place.
  ratePizza(pizzaId, stars) {
    const res = request('POST', this.baseUrl, '/api/ratings', {
      body: { pizza_id: pizzaId, stars: stars },
      token: this.token,
      expected: 201,
    });
    return res.json('id');
  }

  getRating(id) {
    return request('GET', this.baseUrl, `/api/ratings/${id}`, {
      token: this.token,
      name: 'GET /api/ratings/{id}',
    }).json();
  }

  deleteRating(id) {
    request('DELETE', this.baseUrl, `/api/ratings/${id}`, {
      token: this.token,
      name: 'DELETE /api/ratings/{id}',
      expected: 204,
    });
  }
}
