// Server-side lessons helper  The SlowShop journeys every lesson in this section reuses.
// Nothing here is typed on camera. It is ordinary k6 from Sections 4 to 9:
// named requests, a login, a cart, an order. The lessons are about what
// the SERVER shows while this runs, so the load itself stays the same.
import http from 'k6/http';
import { check } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Merge extra headers (traceparent, baggage) into a request's params.
function params(name, extraHeaders, auth) {
  const headers = Object.assign({}, JSON_HEADERS, extraHeaders || {});
  if (auth) headers.Authorization = `Bearer ${auth}`;
  return { headers, tags: { name } };
}

// A visitor: list a page of products, open one, look at its recommendations.
// `headersFor(name)` lets a lesson add its own headers per request.
export function browse(headersFor = () => ({})) {
  const page = Math.floor(Math.random() * 50);
  const list = http.get(`${BASE_URL}/api/products?page=${page}&size=20`, params('GET /api/products', headersFor('GET /api/products')));
  check(list, { 'products: 200': (r) => r.status === 200 });

  const id = 1 + Math.floor(Math.random() * 10000);
  const one = http.get(`${BASE_URL}/api/products/${id}`, params('GET /api/products/{id}', headersFor('GET /api/products/{id}')));
  check(one, { 'product: 200': (r) => r.status === 200 });

  const rec = http.get(
    `${BASE_URL}/api/products/${id}/recommendations`,
    params('GET /api/products/{id}/recommendations', headersFor('GET /api/products/{id}/recommendations')),
  );
  check(rec, { 'recommendations: 200': (r) => r.status === 200 });
  return { list, one, rec };
}

// A buyer: log in as one of the 50,000 seeded users, add one item, check out.
export function buy(headersFor = () => ({})) {
  const n = 1 + Math.floor(Math.random() * 50000);
  const login = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: `user${n}@example.test`, password: 'Passw0rd!' }),
    params('POST /api/auth/login', headersFor('POST /api/auth/login')),
  );
  if (!check(login, { 'login: 200': (r) => r.status === 200 })) return { login };
  const token = login.json('token');

  const productId = 1 + Math.floor(Math.random() * 10000);
  const cart = http.post(
    `${BASE_URL}/api/cart/items`,
    JSON.stringify({ productId, qty: 1 }),
    params('POST /api/cart/items', headersFor('POST /api/cart/items'), token),
  );
  check(cart, { 'cart: 201': (r) => r.status === 201 });

  const order = http.post(`${BASE_URL}/api/orders`, '{}', params('POST /api/orders', headersFor('POST /api/orders'), token));
  check(order, { 'order: 201': (r) => r.status === 201 });
  return { login, cart, order };
}

// An analyst: the heavy "top products" report. fresh=true skips the cache,
// so every call runs the big aggregate query and holds a database
// connection for as long as it takes.
export function report(headersFor = () => ({})) {
  const days = 1 + Math.floor(Math.random() * 365);
  const res = http.get(
    `${BASE_URL}/api/reports/top-products?days=${days}&fresh=true`,
    params('GET /api/reports/top-products', headersFor('GET /api/reports/top-products')),
  );
  check(res, { 'report: 200': (r) => r.status === 200 });
  return { report: res };
}

// Switch one of SlowShop's planted faults on or off (PUT /admin/faults/{name}).
// extraHeaders lets the caller add baggage, so the server's "FAULT x -> ON"
// log line carries the test id too.
export function setFault(name, enabled, extraHeaders) {
  const res = http.put(`${BASE_URL}/admin/faults/${name}`, JSON.stringify({ enabled }), {
    headers: Object.assign({}, JSON_HEADERS, extraHeaders || {}),
    tags: { name: 'PUT /admin/faults/{name}' },
  });
  if (res.status !== 200) console.warn(`could not set fault ${name}=${enabled}: HTTP ${res.status}`);
  return res.status === 200;
}
