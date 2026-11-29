// Custom metrics: counter, rate, trend, with a practical example
// http_req_duration measures single requests. A business cares about the
// whole order: "how long until a customer has a pizza AND rated it?"
// Target: QuickPizza on http://localhost:3333
//
//   k6 run 06_custom_metrics.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// Three metrics that describe the ORDER, not the HTTP calls.
// Trend with `true`: the values are time, so k6 prints them as ms and s.
// Create metrics in the init stage, at the top level. k6 does not allow
// creating a metric inside the default function.
const orderTime = new Trend('order_flow_duration', true);
const orderOk = new Rate('order_success');
const ordersDone = new Counter('orders_completed');

// ---
// Now the business rules read like the requirement document:
// 95% of orders finish within 400 ms, 99% of orders succeed,
// and the test must have completed at least 30 orders to mean anything.
// The last one protects you from a "green" test that barely ran.
export const options = {
  vus: 3,
  duration: '15s',
  thresholds: {
    order_flow_duration: ['p(95)<400'],
    order_success: ['rate>0.99'],
    orders_completed: ['count>=30'],
    'order_flow_duration{diet:vegetarian}': ['p(95)<400'],
  },
};

// ---
// One order = two requests. We take the time at the start and at the end
// and add the difference to the trend. Think time is NOT inside the flow:
// we want system time, not the time a person spends reading.
function placeOrder(vegetarian) {
  const started = Date.now();
  const pizza = http.post(`${BASE}/api/pizza`, JSON.stringify({ mustBeVegetarian: vegetarian }), JSON_AUTH);
  if (pizza.status !== 200) {
    return false;
  }
  const rating = http.post(`${BASE}/api/ratings`, JSON.stringify({ stars: 5, pizza_id: pizza.json('pizza.id') }), JSON_AUTH);

  // ---
  // add(value, tags): the second argument tags this one sample.
  // That gives us the same metric split by diet, for free.
  orderTime.add(Date.now() - started, { diet: vegetarian ? 'vegetarian' : 'any' });
  return rating.status === 201;
}

// ---
// The Rate gets true or false for EVERY attempt, so failures are counted too.
// The common mistake is to add only the successes. Then the rate is always 100%.
export default function () {
  const ok = placeOrder(Math.random() < 0.3);
  orderOk.add(ok);
  if (ok) {
    ordersDone.add(1);
  }
  sleep(0.3);
}
