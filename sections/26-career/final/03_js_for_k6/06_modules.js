// JavaScript for k6: import and export.
// Run: k6 run 06_modules.js

// ---
// Three kinds of import you will see in k6 scripts.
// 1. Built-in modules start with k6/ and ship inside the k6 binary.
// 2. Local files start with ./ or ../ and need the .js ending.
// 3. Remote modules are a full https URL; k6 downloads them once and caches them.
// k6 is not Node.js: there is no node_modules lookup and no require('fs').
import { check } from 'k6';
import getQuotes, { recommend, BASE_URL } from './lib/pizza.js';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.6.0/index.js';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };

// ---
// "import * as" collects every named export of a file under one name.
// Handy when two modules export a function with the same name.
import * as pizza from './lib/pizza.js';

// ---
// k6 itself reads named exports from YOUR file: options, setup, teardown
// and handleSummary. Spell them exactly, or k6 ignores them without an error.
export function setup() {
  return { token: 'abcdef0123456789' };
}

export default function (data) {
  // ---
  // The default export of lib/pizza.js arrives under the name we chose (getQuotes).
  // The named exports keep their names.
  const quotes = getQuotes();
  const res = recommend(data.token, { maxCaloriesPerSlice: randomIntBetween(500, 1000) });

  // ---
  // Same function through the namespace import: pizza.recommend is recommend.
  check(res, { 'pizza recommended': (r) => r.status === 200 });
  console.log(BASE_URL, quotes.status, res.json('pizza.name'), pizza.recommend === recommend);
}
