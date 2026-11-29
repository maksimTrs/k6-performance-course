// JavaScript for k6: const, let and the basic types.
// Run: k6 run 01_variables.js

// --- keep
// One run of the default function is enough: this file teaches the language, not load.
export const options = { vus: 1, iterations: 1 };

// ---
// const is a name that is never pointed at something else.
// Use const by default. A reader then knows the value does not change below.
// This runs once per VU, before any iteration: k6 calls it the init context.

  // ---
  // let is for a name you will re-assign, like a counter or a running total.
  // Do not use var: it leaks out of blocks and hides bugs.


  // ---
  // The types you meet in every k6 script: string, number, boolean,
  // null (empty on purpose) and undefined (never set).
  // typeof tells you what you are holding when a response surprises you.


  // ---
  // The common mistake: == converts types before comparing, === does not.
  // An HTTP status is a number. A value read from a CSV file is a string.
  // Always compare with === so '200' and 200 are never mixed up silently.


  // ---
  // const stops re-assignment, not change inside an object.
  // Trying to re-assign a const throws a TypeError, which we catch to show it.
