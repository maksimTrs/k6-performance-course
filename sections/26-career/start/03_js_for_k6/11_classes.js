// JavaScript for k6: a class as a small API client.
// Run: k6 run 11_classes.js
import http from 'k6/http';
import { check } from 'k6';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 2, iterations: 2 };

// ---
// A class bundles data (the base URL, the token) with the functions that
// use it. The constructor runs when you write "new PizzaClient(...)".
// "this" is the object being built.


  // ---
  // A method that keeps state: after login the client remembers the token,
  // so test code never passes it around by hand.


  // ---
  // A getter looks like a property but is computed each time it is read.
  // Headers are built in one place: change the auth scheme once, not in 40 requests.


  // ---
  // The "name" tag groups URLs with ids under one label in the results,
  // so /api/pizza/1 and /api/pizza/2 do not become thousands of series.


// ---
// One client per VU, created in init code. Each VU has its own runtime,
// so each gets its own object and its own token. Nothing is shared by accident.

  // ---
  // The test now reads like the user journey. The HTTP details live in the class.
