// JavaScript for k6: functions and arrow functions.
// Run: k6 run 02_functions.js
import http from 'k6/http';
import { check } from 'k6';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';

// ---
// A function declaration: a named block of steps you can call many times.
// Parameters come in, one value goes back with return.
// A default value (= 1000) is used when the caller passes nothing.
function pizzaRequestBody(maxCalories = 1000, vegetarian = false) {
  return JSON.stringify({ maxCaloriesPerSlice: maxCalories, mustBeVegetarian: vegetarian });
}

// ---
// An arrow function is the short form: (inputs) => result.
// With one expression there are no braces and no return keyword.
// With braces you must write return yourself; forgetting it gives undefined.
const isOk = (res) => res.status === 200;
const describe = (res) => {
  const ms = res.timings.duration.toFixed(1);
  return `${res.status} in ${ms} ms`;
};

// ---
// k6 calls YOUR function: the default export is one iteration of one VU.
// That is why it is "export default function" and not a call you make.
export default function () {
  const res = http.get(`${BASE_URL}/api/quotes`);
  console.log(describe(res));

  // ---
  // check() takes an object of name -> function. Each function receives the
  // response and returns true or false. Arrow functions keep this readable.
  // Passing isOk (no brackets) hands over the function itself; isOk() would call it.
  check(res, {
    'status is 200': isOk,
    'has quotes': (r) => r.json('quotes').length > 0,
  });

  // ---
  // Functions are values: you can keep them in an object and pick one by name.
  // This is how a script chooses a behaviour from an environment variable.
  const bodies = {
    any: () => pizzaRequestBody(),
    light: () => pizzaRequestBody(500),
    veggie: () => pizzaRequestBody(1000, true),
  };
  const kind = __ENV.KIND || 'veggie';
  console.log(kind, bodies[kind]());
}
