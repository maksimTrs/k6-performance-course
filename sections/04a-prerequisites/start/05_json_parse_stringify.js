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


  // ---
  // JSON.stringify goes the other way: object in, text out.
  // A third argument of 2 indents it, which is easier to read in a log.


  // ---
  // A response body arrives as text too. You could JSON.parse it yourself,
  // but k6 gives you res.json(), which does the same thing.


  // ---
  // res.json() also takes a PATH, so you can pick one value without
  // walking the object: dots between keys, a number for a position,
  // and # for "how many". You will use this in nearly every check.


  // ---
  // Sending JSON: stringify the object yourself and say so in the
  // Content-Type header. Then read the answer with a path.


  // ---
  // The trap: pass the OBJECT instead of the text and k6 sends it as a web
  // form (maxCaloriesPerSlice=900&...), whatever your header says.
  // The API cannot read it and answers 400.


  // ---
  // The other trap: not every answer is JSON. The home page is HTML, and
  // parsing it throws an error that would end the iteration (res.json()
  // throws too). try/catch catches the error so you can log what you got.
