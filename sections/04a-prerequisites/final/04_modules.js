// Modules: import and export
// Run:  k6 run -q --summary-mode=disabled 04_modules.js
// Then: node 04_modules.js        (to see that a k6 script is not a Node.js program)

// --- keep
// A module is a file that shares some of its names with other files.
// import brings names in. Three kinds of import appear in this course.
// 1. Built-in modules ship inside k6 and start with "k6".
//    Without braces you get the module's DEFAULT export (http here).
//    With braces you pick NAMED exports (check and sleep).
import http from 'k6/http';
import { check, sleep } from 'k6';

// --- keep
// 2. Your own files. The path starts with ./ (this folder) or ../ (one
//    folder up) and must end in .js: k6 does not guess the ending.
//    getQuotes is that file's default export; we may call it anything.
//    The names in braces must match the names the file exports.
import getQuotes, { BASE_URL, recommendPizza } from './lib/pizza.js';

// --- keep
// 3. Remote modules: a full https address. k6 downloads the file on the
//    first run and keeps a copy. jslib.k6.io hosts the k6 team's helper
//    libraries. Pin the version in the address, so a new release of the
//    library cannot change your test overnight.
import { randomIntBetween, randomItem } from 'https://jslib.k6.io/k6-utils/1.6.0/index.js';

// --- keep
// "import * as" puts every named export of a file under one name.
// Handy when two modules export functions with the same name.
import * as pizza from './lib/pizza.js';

// ---
// Exports work the other way round: k6 itself imports names from YOUR file.
// It looks for options, the default function, setup, teardown and
// handleSummary, spelled exactly like that.
export const options = { vus: 1, iterations: 1 };

export default function () {
  // ---
  // Use the imported names like your own. The module hides the token and
  // the headers, so this file only says what it wants.
  const quotes = getQuotes();
  const res = recommendPizza({ maxCaloriesPerSlice: randomIntBetween(500, 1000) });
  check(res, { 'pizza recommended': (r) => r.status === 200 });
  console.log(`${BASE_URL} quotes: ${quotes.status}, pizza: ${res.json('pizza.name')}`);

  // ---
  // A remote helper and a built-in one: a random dough, a short pause.
  // pizza.recommendPizza is the very same function as recommendPizza.
  console.log(`random dough: ${randomItem(['Thin', 'Thick', 'Stuffed'])}`);
  sleep(0.5);
  console.log(`same function? ${pizza.recommendPizza === recommendPizza}`);

  // ---
  // k6 is not Node.js and not a browser. It does not look in a
  // node_modules folder, and it has no fs module and no fetch(). A package
  // from npm only works if it is plain JavaScript bundled into one file.
  // The opposite is also true: Node.js cannot run this file, because it
  // has never heard of a module called k6. Try it: node 04_modules.js
  console.log(`http.get is a ${typeof http.get}, fetch is ${typeof fetch}`);
}
