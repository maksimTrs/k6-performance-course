// Values, variables and objects
// Run:  k6 run -q --summary-mode=disabled 01_values_variables_objects.js
//       k6 run -q --summary-mode=disabled -e BASE_URL=http://staging:3333 01_values_variables_objects.js
// -q hides the progress bar, --summary-mode=disabled hides the end-of-test
// report. In this section we only want to see our own console.log lines.

// --- keep
// Not typed on camera. k6 calls the default function below once, with one
// virtual user. The next section explains options; here they keep the run tiny.
export const options = { vus: 1, iterations: 1 };

// ---
// const gives a value a name that will never point at anything else.
// Use const by default: a reader then knows the value does not change below.
// This line is in almost every script of the course. __ENV holds the
// environment variables, and -e BASE_URL=... on the command line sets one.
// || means "or": if BASE_URL was not given, use the local address.


// --- keep
// The function k6 runs for us. Everything we type below goes inside it.
export default function () {
  // ---
  // let is for a name you will change later, like a counter.
  // Do not use var: it is older, leaks out of blocks and hides bugs.


  // ---
  // The five kinds of simple values you will meet in every script.
  // typeof tells you what you are holding when an answer surprises you.
  // null means "empty on purpose", undefined means "never set".


  // ---
  // Text from the outside world is always a string: an environment variable,
  // a line of a CSV file. Number() turns it into a number.
  // Compare with ===, never ==. == converts types first, so '200' == 200
  // is true and a real bug slips through. === says false.


  // ---
  // Template literals: back-ticks, and ${...} to put a value inside.
  // This is how every URL in the course is built.


  // ---
  // An object groups named values: key: value, separated by commas.
  // Objects can hold objects. This is exactly the shape k6 wants for the
  // headers of a request. Read a value with a dot, or with square brackets
  // when the key has a dash or a space in it.


  // ---
  // Spread (...) copies the keys of one object into a new one. The course
  // uses it to add one header to a shared set without changing the shared set.
  // Keys written later win.


  // ---
  // Destructuring pulls keys out of an object into names of their own.
  // Object.entries gives [key, value] pairs, handy for printing.


  // ---
  // The trap: const stops re-assignment, not change INSIDE an object.
  // We can change settings.vus, but pointing BASE_URL somewhere else throws.
