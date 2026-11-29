// Parsing JSON and correlation: carry the id forward
// Run: k6 run 03_json_parsing_correlation.js
// API: POST /api/pizza -> 200 {pizza:{id,name,dough,ingredients[],tool},calories,vegetarian}
//      GET  /api/pizza/{id} -> 200 pizza

// --- keep
// Imports, base URL and a ready-made token. QuickPizza accepts this fixed token for
// anonymous users. Soon we log in and earn our own.
import http from 'k6/http';
import { check, fail } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const params = {
  headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' },
};

export default function () {
  // ---
  // Step 1: ask for a pizza. The server INVENTS an id we cannot know in advance.
  // Correlation means: read that value from one response and use it in the next request.
  // A recorded script with a hard-coded id works once and then tests nothing real.


  // ---
  // Guard before you parse. If the request failed the body is an error, maybe not JSON,
  // and every line below would crash with a confusing message. fail() stops THIS
  // iteration with a clear reason and the VU starts the next one.


  // ---
  // Two ways to read the body. res.json() parses everything into an object.
  // res.json('pizza.id') takes a path and returns just that value.
  // Paths can go into arrays too: 'pizza.ingredients.0.name' and '#' for the count.


  // ---
  // The business rule is in the data, so check the data. We asked for a vegetarian
  // pizza that is not cut with scissors. every() walks the array we parsed.


  // ---
  // Step 2: carry the id forward into the URL of the next request.
  // Trap from the lesson on tags: a different id in every URL creates a new metric series per pizza.
  // The name tag groups them all under one label.


  // ---
  // Prove the chain: the pizza we fetched is the pizza we were given.
  // If this check passes, the id really travelled from response one to request two.
