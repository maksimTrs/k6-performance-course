// JavaScript for k6: const, let and the basic types.
// Run: k6 run 01_variables.js

// --- keep
// One run of the default function is enough: this file teaches the language, not load.
export const options = { vus: 1, iterations: 1 };

// ---
// const is a name that is never pointed at something else.
// Use const by default. A reader then knows the value does not change below.
// This runs once per VU, before any iteration: k6 calls it the init context.
const BASE_URL = 'http://localhost:3333';
const MAX_CALORIES = 1000;

export default function () {
  // ---
  // let is for a name you will re-assign, like a counter or a running total.
  // Do not use var: it leaks out of blocks and hides bugs.
  let attempts = 0;
  attempts = attempts + 1;
  attempts += 1;
  console.log(`attempts is ${attempts}`);

  // ---
  // The types you meet in every k6 script: string, number, boolean,
  // null (empty on purpose) and undefined (never set).
  // typeof tells you what you are holding when a response surprises you.
  const name = 'Margherita';
  const price = 9.5;
  const vegetarian = true;
  const coupon = null;
  let notes;
  console.log(typeof name, typeof price, typeof vegetarian, coupon, notes);

  // ---
  // The common mistake: == converts types before comparing, === does not.
  // An HTTP status is a number. A value read from a CSV file is a string.
  // Always compare with === so '200' and 200 are never mixed up silently.
  const statusFromCsv = '200';
  console.log('loose ==  :', statusFromCsv == 200);
  console.log('strict ===:', statusFromCsv === 200);
  console.log('converted :', Number(statusFromCsv) === 200);

  // ---
  // const stops re-assignment, not change inside an object.
  // Trying to re-assign a const throws a TypeError, which we catch to show it.
  const order = { size: 'large' };
  order.size = 'small';
  try {
    MAX_CALORIES = 500;
  } catch (err) {
    console.log(`const cannot be re-assigned: ${err.name}`);
  }
  console.log(BASE_URL, order.size, MAX_CALORIES);
}
