// Functions and arrow functions
// Run:  k6 run -q 03_functions_arrows.js
// This time we keep the end-of-test report: it lists the checks by name.

// --- keep
// Not typed on camera. The two imports are explained in the modules lesson:
// http sends requests, check tests a value. One user, one run.
import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 1, iterations: 1 };
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// A function is a named piece of work you can run again and again.
// It takes parameters (min, max) and gives back one value with return.
// This one picks a random pause between min and max seconds: the
// "think time" of a user, which comes back in the next section.


// ---
// A default value is used when the caller leaves a parameter out.
// The function builds the body of a pizza request as an object.


// ---
// An arrow function is a shorter way to write a function: parameters,
// then =>, then the result. With no curly braces the value after the
// arrow IS the return value. This is the form you will see in every check.


// ---
// With curly braces you need return, like a normal function.
// Use this form when the function needs more than one line.


// --- keep
// The function k6 runs for us. Everything we type below goes inside it.
export default function () {
  // ---
  // Call a function by writing its name and the values in brackets.


  // ---
  // Functions are values. You can store them, put them in an object and
  // hand them to another function, which calls them later.
  // That is exactly what check() does: it takes the response and an object
  // of NAMED functions, calls each one, and records true or false.
  // Note: isOk without brackets passes the function; isOk() would call it.


  // ---
  // A function that takes a function: run some work and time it.
  // k6's group() has the same shape: a name, then an arrow function
  // with the steps inside.


  // ---
  // The trap. Curly braces but no return: the function returns undefined,
  // which counts as false. The check fails although the status IS 200.
