// JavaScript for k6: objects, destructuring and spread.
// Run: k6 run 03_objects.js
import http from 'k6/http';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';

// ---
// An object groups named values. The options object, request params,
// headers and tags in k6 are all plain objects like this one.

  // ---
  // Read with a dot when you know the key, with brackets when the key
  // is in a variable or has a dash in it ('Content-Type').


  // ---
  // Spread (...) copies an object and lets you override some keys.
  // The trap: the copy is shallow. Spread headers again, or you change
  // the shared defaultParams.headers for every later request.


  // ---
  // Shorthand: when the variable has the same name as the key, write it once.


  // ---
  // Destructuring pulls keys out of an object into variables in one line.
  // "pizza: { name, dough }" reaches into the nested pizza object.
  // "calories = 0" is a default for a key that may be missing.


  // ---
  // Object.entries turns an object into [key, value] pairs you can loop over.
  // Useful to print every timing phase of one slow request.
