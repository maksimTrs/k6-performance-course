// JavaScript for k6: a class as a small API client.
// Run: k6 run 11_classes.js
import http from 'k6/http';
import { check } from 'k6';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 2, iterations: 2 };

// ---
// A class bundles data (the base URL, the token) with the functions that
// use it. The constructor runs when you write "new PizzaClient(...)".
// "this" is the object being built.
class PizzaClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.token = null;
  }

  // ---
  // A method that keeps state: after login the client remembers the token,
  // so test code never passes it around by hand.
  login(username, password) {
    const res = http.post(`${this.baseUrl}/api/users/token/login`,
      JSON.stringify({ username, password }),
      { headers: { 'Content-Type': 'application/json' }, tags: { name: 'login' } });
    this.token = res.json('token');
    return res;
  }

  // ---
  // A getter looks like a property but is computed each time it is read.
  // Headers are built in one place: change the auth scheme once, not in 40 requests.
  get headers() {
    return { 'Content-Type': 'application/json', Authorization: `Token ${this.token}` };
  }

  // ---
  // The "name" tag groups URLs with ids under one label in the results,
  // so /api/pizza/1 and /api/pizza/2 do not become thousands of series.
  recommend(restrictions = {}) {
    return http.post(`${this.baseUrl}/api/pizza`, JSON.stringify(restrictions),
      { headers: this.headers, tags: { name: 'recommend' } });
  }

  rate(pizzaId, stars) {
    return http.post(`${this.baseUrl}/api/ratings`, JSON.stringify({ pizza_id: pizzaId, stars }),
      { headers: this.headers, tags: { name: 'rate' } });
  }
}

// ---
// One client per VU, created in init code. Each VU has its own runtime,
// so each gets its own object and its own token. Nothing is shared by accident.
const client = new PizzaClient(__ENV.BASE_URL || 'http://localhost:3333');

export default function () {
  // ---
  // The test now reads like the user journey. The HTTP details live in the class.
  if (!client.token) client.login('default', '12345678');
  const pizza = client.recommend({ maxCaloriesPerSlice: 1000, mustBeVegetarian: true });
  const rating = client.rate(pizza.json('pizza.id'), 5);
  check(rating, { 'rating saved': (r) => r.status === 201 });
  console.log(`VU ${__VU}: ${pizza.json('pizza.name')} -> rating status ${rating.status}`);
}
