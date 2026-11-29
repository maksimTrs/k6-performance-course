# Prerequisites: the JavaScript you will read and write (new Section 4)

Seven lessons for viewers who have never written JavaScript. Every example is a k6 script (k6 runs the
JavaScript, not Node.js) and uses only the idioms that the later sections really use (inventory below).
Run commands assume `cd sections/04a-prerequisites/final` and QuickPizza on `http://localhost:3333`
(`-e BASE_URL=...` points elsewhere). All seven were run on k6 v2.4.0 on the lane 3 box: `RUNLOG.md`.

`-q --summary-mode=disabled` keeps the screen to our own `console.log` lines (the end-of-test report is Section 5's
subject). 4.3 keeps the report because it shows the checks.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 4.1 | Values, variables and objects | code | `final/01_values_variables_objects.js` | `k6 run -q --summary-mode=disabled 01_values_variables_objects.js` | `attempts: 2`; the five types; `loose == : true \| strict ===: false`; `as text: 10.5 \| as a number: 1.5`; a URL built with a template literal; header values read with dot and brackets; `1 key in the shared set, 2 in the copy`; `5 users for 30s`; `re-assigning a const: TypeError` |
| 4.2 | Arrays and loops | code | `final/02_arrays_loops.js` | `k6 run -q --summary-mode=disabled 02_arrays_loops.js` | first/last item, push/includes/join, the `stages` array read like a table, three doughs from `for...of`, `attempt 1..3 of 3`, `map/filter/find` results with `undefined` for a missing item, the guard, a random and a per-VU pick |
| 4.3 | Functions and arrow functions | code | `final/03_functions_arrows.js` | `k6 run -q 03_functions_arrows.js` | a random pause, default parameters, `all three checks passed: true`, a timed helper (`group()`'s shape), the summary with `✗ curly braces, no return` (3 of 4 checks) |
| 4.4 | Modules: import and export | code | `final/04_modules.js` + `final/lib/pizza.js` | `k6 run -q --summary-mode=disabled 04_modules.js`; `node 04_modules.js` | built-in, local and remote imports working (`quotes: 200, pizza: …`, a random dough from jslib, `same function? true`, `fetch is undefined`); then Node.js failing with `Cannot find package 'k6'` |
| 4.5 | JSON: parse and stringify | code | `final/05_json_parse_stringify.js` | `k6 run -q --summary-mode=disabled 05_json_parse_stringify.js` | `string -> object`, compact and indented `JSON.stringify`, `res.json()` and paths `quotes.0` / `quotes.#`, a `200` POST with a stringified body, the same POST with the object answering `400 invalid character 'e'…`, `SyntaxError` on the HTML home page |
| 4.6 | Promises and async/await, just enough | code | `final/06_promises_async_await.js` | `k6 run -q --summary-mode=disabled 06_promises_async_await.js` | two one-second calls in a row `2002 ms`, one awaited `1000 ms`, both with `Promise.all` `1001 ms`, an own timer promise, `status undefined (it is a Promise)` without await |
| 4.7 | Reading a k6 script line by line: every function we will use | code (reading) | `final/07_read_a_k6_script.js` + `final/data/restrictions.json` | `k6 run 07_read_a_k6_script.js` | nothing typed (every block is `keep`): the script is read top to bottom, then run: 20 s, up to 3 VUs, groups setup/browse/order, all checks and four thresholds green, the extra line `pizza orders: p(95) … ms over 16 iterations`, exit 0 |

Counts: code 7 (one of them reading-only). No theory-only lesson, no install.

## Inventory: what the later sections use (sections 04-13 of the repo, grepped 2026-11-18)

Imports, by count: `k6/http` 73, `k6` (`check` 164 calls, `sleep` 63, `group` 15, `fail` 10) 77, `k6/metrics`
(`Trend`, `Counter`, `Rate`, `Gauge`) 15, `k6/execution` 13, `k6/browser` 9, jslib `k6-utils`
(`randomIntBetween`, `randomItem`, `uuidv4`, async `check`) 8, `k6/data` (`SharedArray`) 3, jslib `k6-summary`
(`textSummary`) 2, `k6/options` (types) 2, plus `k6/net/grpc`, `k6/websockets`, `k6/crypto`, `k6/encoding`,
`k6/secrets`, `k6/x/*` extensions, papaparse and k6-testing from jslib in their own sections.

k6 calls: `http.get` 104, `http.post` 82, `http.request` 17, `http.url` 18, `http.batch` 5, `http.asyncRequest` 2,
`http.expectedStatuses` 5, `res.json(...)` ~70, `res.status`/`r.status` ~150, `res.timings`, `res.headers`,
`open()` 27, `exec.vu.idInTest` 11, `exec.test.abort` 6, `handleSummary` 24, `__ENV` 158, `__VU` 26, `__ITER` 24;
browser: `page.goto`, `page.locator`, `page.getByRole` (all awaited).

Language: template literals (~600 lines with back-ticks), arrow functions 242, `export const` 92,
`export default function` 72, `export function` 69, `JSON.stringify` 97, spread `...` 48, `Date.now()` 48,
`Number()` 27, `toFixed` 25, `join` 22, `async function` 22 / `await` 129 (browser), `switch` 18, `while` 16,
`String()` 15, `try/catch` 14, `includes` 13, `JSON.parse` 13, `Math.random` 13, `push` 9, `for...of` 9,
`for (let i...)` 8, `every` 8, `Math.floor` 7, `map` 5, `Object.keys` 5, `Object.entries` 4, `Promise.all` 4,
`find` 3, classes 3.

Where each is taught: 4.1 const/let, types, `===`, `Number()`, `__ENV ||` default, template literals, objects,
spread, destructuring, `Object.keys/entries`; 4.2 arrays, `push/includes/join`, `for...of`, indexed `for`,
`map/filter/find/every`, `Math.random/Math.floor`, `__VU %`; 4.3 functions, defaults, arrows (both forms),
functions as values (`check`), callbacks (`group` shape), `Date.now()`, `toFixed`; 4.4 `import`/`export` (default,
named, namespace), built-in / local / remote (jslib) modules, k6 is not Node.js; 4.5 `JSON.parse/stringify`,
`res.json()` with paths, posting JSON, `try/catch`; 4.6 promises, `async/await`, `Promise.all`,
`http.asyncRequest`, `setTimeout`; 4.7 every k6 piece in one script: imports, init code, `open` + `SharedArray`,
`Trend`, `options` (stages, thresholds), `setup`, default with `group/check/sleep`, `exec.vu.idInTest`,
`randomIntBetween`, `teardown`, `handleSummary` + `textSummary`. Left to their own sections: `switch`, `while`,
classes (Section 9 refactor), `http.batch`, browser APIs.

## Facts confirmed by running (k6 v2.4.0)

- `console.log` of an object prints it as `{ name: "Thin", … }`; inside a template literal it prints `[object Object]`.
- `typeof require` is `function` in k6 (CommonJS `require` exists); `typeof fetch` is `undefined`.
- A block-bodied arrow function with no `return` makes a check fail (`✗ … 0% — ✓ 0 / ✗ 1`).
- Passing an object as the POST body sends `excludedTools=Knife&maxCaloriesPerSlice=900&mustBeVegetarian=true`;
  QuickPizza answers `400 {"error":"invalid character 'e' looking for beginning of value"}`.
- `res.json()` on HTML throws a `GoError`; `JSON.parse` on the same body throws `SyntaxError` (the lesson uses
  `JSON.parse` so the error name is the standard one).
- `http.asyncRequest` returns a `Promise`; without `await`, `.status` is `undefined`.
- `setTimeout` exists in k6 v2.4 (global).
- `node 04_modules.js` (Node 20) fails with `ERR_MODULE_NOT_FOUND: Cannot find package 'k6'`.
- `-q --summary-mode=disabled` (or `K6_SUMMARY_MODE=disabled`) prints only the console lines.

## Notes for the recording

- Imports that sit in a typed block are kept in `start/` (the generator keeps import lines), so 4.4 explains the
  import lines on screen (highlights), it does not type them; it types the code that uses them.
- 4.7 is reading only: `start/` equals `final/`. Scroll and highlight; run it; read the summary.
- Interactive terminals print `INFO[0000] <text>  source=console`; the RUNLOG shows the non-TTY form.
