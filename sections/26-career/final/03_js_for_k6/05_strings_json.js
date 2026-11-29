// JavaScript for k6: template literals, JSON.stringify and JSON.parse.
// Run: k6 run 05_strings_json.js
import http from 'k6/http';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';

export default function () {
  // ---
  // A template literal uses backticks and ${...} to put values in a string.
  // encodeURIComponent makes a value safe inside a URL (spaces, &, /).
  const type = 'olive oil';
  const url = `${BASE_URL}/api/ingredients/${encodeURIComponent(type)}`;
  console.log(url);

  // ---
  // An HTTP body is text. JSON.stringify turns an object into that text.
  // The classic mistake: passing the object itself. k6 then sends it as a
  // form (a=1&b=2), the API answers 400, and the script "looks" right.
  const payload = { maxCaloriesPerSlice: 900, mustBeVegetarian: false, excludedTools: ['Knife'] };
  const body = JSON.stringify(payload);
  console.log(typeof payload, '->', typeof body, body);

  // ---
  // Tell the server what the text is. Without Content-Type the server
  // has to guess, and some frameworks refuse.
  const params = {
    headers: { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' },
  };
  const res = http.post(`${BASE_URL}/api/pizza`, body, params);

  // ---
  // res.body is text again. res.json() parses it; res.json('a.b') picks a path.
  // JSON.parse does the same for any string, for example a line from a file.
  console.log('raw starts with:', res.body.slice(0, 40));
  const data = res.json();
  const sameData = JSON.parse(res.body);
  console.log(data.pizza.name === sameData.pizza.name, res.json('pizza.dough.name'));

  // ---
  // Parsing text that is not JSON throws. An error page from a proxy is HTML,
  // so guard the parse when the status is not what you expected.
  const notJson = http.get(`${BASE_URL}/`);
  try {
    JSON.parse(notJson.body);
  } catch (err) {
    console.log(`not JSON (${notJson.headers['Content-Type']}): ${err.name}`);
  }

  // ---
  // The third argument of stringify pretty-prints. Use it for one debug
  // line, never inside a loop at load: logging costs CPU on the load generator.
  console.log(JSON.stringify({ id: data.pizza.id, name: data.pizza.name }, null, 2));
}
