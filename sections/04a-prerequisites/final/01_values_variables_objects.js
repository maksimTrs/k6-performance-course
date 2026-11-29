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
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// --- keep
// The function k6 runs for us. Everything we type below goes inside it.
export default function () {
  // ---
  // let is for a name you will change later, like a counter.
  // Do not use var: it is older, leaks out of blocks and hides bugs.
  let attempts = 0;
  attempts = attempts + 1;
  attempts += 1;
  console.log(`attempts: ${attempts}, base url: ${BASE_URL}`);

  // ---
  // The five kinds of simple values you will meet in every script.
  // typeof tells you what you are holding when an answer surprises you.
  // null means "empty on purpose", undefined means "never set".
  const name = 'Thin';
  const caloriesPerSlice = 100;
  const vegetarian = true;
  const coupon = null;
  let notes;
  console.log(typeof name, typeof caloriesPerSlice, typeof vegetarian, coupon, notes);

  // ---
  // Text from the outside world is always a string: an environment variable,
  // a line of a CSV file. Number() turns it into a number.
  // Compare with ===, never ==. == converts types first, so '200' == 200
  // is true and a real bug slips through. === says false.
  const statusFromFile = '200';
  console.log('loose == :', statusFromFile == 200, '| strict ===:', statusFromFile === 200);
  console.log('converted:', Number(statusFromFile) === 200);
  const fromEnv = __ENV.THINK_TIME || '1';
  console.log('as text:', fromEnv + 0.5, '| as a number:', Number(fromEnv) + 0.5);

  // ---
  // Template literals: back-ticks, and ${...} to put a value inside.
  // This is how every URL in the course is built.
  const id = 42;
  const url = `${BASE_URL}/api/pizza/${id}`;
  console.log(url);

  // ---
  // An object groups named values: key: value, separated by commas.
  // Objects can hold objects. This is exactly the shape k6 wants for the
  // headers of a request. Read a value with a dot, or with square brackets
  // when the key has a dash or a space in it.
  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Token abcdef0123456789',
    },
    timeout: '10s',
  };
  console.log(params.timeout, params.headers['Content-Type'], params.headers.Authorization);

  // ---
  // Spread (...) copies the keys of one object into a new one. The course
  // uses it to add one header to a shared set without changing the shared set.
  // Keys written later win.
  const JSON_HEADERS = { 'Content-Type': 'application/json' };
  const authHeaders = { ...JSON_HEADERS, Authorization: 'Token abcdef0123456789' };
  console.log(Object.keys(JSON_HEADERS).length, 'key in the shared set,', Object.keys(authHeaders).length, 'in the copy');

  // ---
  // Destructuring pulls keys out of an object into names of their own.
  // Object.entries gives [key, value] pairs, handy for printing.
  const settings = { vus: 5, duration: '30s' };
  const { vus, duration } = settings;
  console.log(`${vus} users for ${duration}`);
  for (const [key, value] of Object.entries(settings)) {
    console.log(`  ${key} = ${value}`);
  }

  // ---
  // The trap: const stops re-assignment, not change INSIDE an object.
  // We can change settings.vus, but pointing BASE_URL somewhere else throws.
  settings.vus = 10;
  try {
    BASE_URL = 'http://other-host';
  } catch (err) {
    console.log(`settings.vus is now ${settings.vus}; re-assigning a const: ${err.name}`);
  }
}
