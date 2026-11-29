// Counter, gauge, rate, trend
// k6 has exactly four metric types. Every built-in metric is one of them.
// Target: QuickPizza, POST /api/pizza
//
//   k6 run 02_metric_types.js

// --- keep
// Imports and settings. Already in the start file, not typed on camera.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter, Gauge, Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:3333';
const JSON_AUTH = {
  headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
};

// ---
// COUNTER: a sum that only goes up. "How many?"
// The summary shows the total and the rate per second.
// Built-in examples: http_reqs, iterations, data_sent.
const pizzas = new Counter('pizzas_recommended');

// ---
// GAUGE: keeps the LAST value, plus the lowest and highest it saw.
// "What is it right now?" Built-in examples: vus, vus_max.
// It has no average. Do not use it for response times.
const lastToppings = new Gauge('last_pizza_toppings');

// ---
// RATE: the share of values that were true. "What percentage?"
// You add true or false. Built-in examples: http_req_failed, checks.
const vegetarian = new Rate('vegetarian_pizzas');

// ---
// TREND: collects every value and gives min, max, avg, median, percentiles.
// "How is it distributed?" Built-in examples: http_req_duration.
// The second argument says if the values are time. Calories are not time,
// so we leave it out and k6 prints plain numbers without "ms".
const calories = new Trend('pizza_calories_per_slice');

// ---
// A second trend, this time for time values, so you see the difference:
// with `true` the summary prints ms and s instead of bare numbers.
const waitTime = new Trend('pizza_wait_time', true);

// ---
// Each type has its own words in a threshold. This is the same list you
// will use in the next lessons: count, value, rate, and avg / p(95) / max.
export const options = {
  vus: 2,
  duration: '10s',
  thresholds: {
    pizzas_recommended: ['count>10'],
    last_pizza_toppings: ['value>0'],
    vegetarian_pizzas: ['rate<0.9'],
    pizza_calories_per_slice: ['avg<1200', 'max<3000'],
    pizza_wait_time: ['p(95)<500'],
  },
};

// ---
// Feed all four from one response, so you can compare how each type
// turns the same pizzas into a different kind of number.
export default function () {
  const res = http.post(`${BASE}/api/pizza`, JSON.stringify({}), JSON_AUTH);
  const pizza = res.json('pizza');
  if (!pizza) {
    return;
  }

  pizzas.add(1);
  lastToppings.add(pizza.ingredients.length);
  vegetarian.add(pizza.ingredients.every((i) => i.vegetarian));
  calories.add(res.json('calories'));
  waitTime.add(res.timings.waiting);
  sleep(0.5);
}
