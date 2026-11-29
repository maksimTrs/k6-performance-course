// JSON: parse and stringify
// Run:  k6 run -q --summary-mode=disabled 05_json_parse_stringify.js

// --- keep
// Not typed on camera. One user, one run, the address and the demo token.
import http from 'k6/http';

export const options = { vus: 1, iterations: 1 };
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';
const TOKEN = 'abcdef0123456789';

export default function () {
  // ---
  // JSON is TEXT that looks like a JavaScript object: keys in double
  // quotes, no functions, no comments. APIs send and receive it.
  // JSON.parse turns the text into a real object you can read.
  const text = '{"name":"Thin","caloriesPerSlice":100,"vegetarian":true}';
  const dough = JSON.parse(text);
  console.log(typeof text, '->', typeof dough, '|', dough.name, dough.caloriesPerSlice);

  // ---
  // JSON.stringify goes the other way: object in, text out.
  // A third argument of 2 indents it, which is easier to read in a log.
  const restrictions = { maxCaloriesPerSlice: 900, mustBeVegetarian: true, excludedTools: ['Knife'] };
  console.log(JSON.stringify(restrictions));
  console.log(JSON.stringify({ name: dough.name, kcal: dough.caloriesPerSlice }, null, 2));

  // ---
  // A response body arrives as text too. You could JSON.parse it yourself,
  // but k6 gives you res.json(), which does the same thing.
  const res = http.get(`${BASE_URL}/api/quotes`);
  console.log(`body is a ${typeof res.body}; parsed by hand: ${JSON.parse(res.body).quotes.length} quotes`);
  console.log(`res.json(): ${res.json().quotes.length} quotes`);

  // ---
  // res.json() also takes a PATH, so you can pick one value without
  // walking the object: dots between keys, a number for a position,
  // and # for "how many". You will use this in nearly every check.
  console.log(`first quote: ${res.json('quotes.0')}`);
  console.log(`how many: ${res.json('quotes.#')}`);

  // ---
  // Sending JSON: stringify the object yourself and say so in the
  // Content-Type header. Then read the answer with a path.
  const params = {
    headers: { 'Content-Type': 'application/json', Authorization: `Token ${TOKEN}` },
  };
  const ok = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(restrictions), params);
  console.log(`stringified body: ${ok.status}, pizza "${ok.json('pizza.name')}" with ${ok.json('pizza.ingredients.#')} ingredients`);

  // ---
  // The trap: pass the OBJECT instead of the text and k6 sends it as a web
  // form (maxCaloriesPerSlice=900&...), whatever your header says.
  // The API cannot read it and answers 400.
  const bad = http.post(`${BASE_URL}/api/pizza`, restrictions, params);
  console.log(`object as body:   ${bad.status} ${bad.body.trim()}`);

  // ---
  // The other trap: not every answer is JSON. The home page is HTML, and
  // parsing it throws an error that would end the iteration (res.json()
  // throws too). try/catch catches the error so you can log what you got.
  const home = http.get(`${BASE_URL}/`);
  try {
    JSON.parse(home.body);
  } catch (err) {
    console.log(`not JSON (${home.headers['Content-Type']}): ${err.name}`);
    console.log(`the body starts with: ${home.body.substring(0, 15)}`);
  }
}
