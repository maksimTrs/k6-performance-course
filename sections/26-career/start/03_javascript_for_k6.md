# The JavaScript you need for k6 (reference set)

Twelve small scripts in `03_js_for_k6/`. Each teaches one idea, runs in a few seconds with one or
two virtual users, and prints its result with `console.log`. Most make one real request to
QuickPizza (`http://localhost:3333`), so start it first.

```bash
cd sections/26-career/final/03_js_for_k6
k6 run 01_variables.js
```

Use this as a lookup, not as a lecture series: when a line in an earlier section looks strange,
find it here.

| # | File | The one idea | The mistake it prevents |
|---|---|---|---|
| 1 | `01_variables.js` | `const` by default, `let` when it changes; the basic types | `==` treating `'200'` and `200` as equal |
| 2 | `02_functions.js` | Functions and arrow functions; k6 calls your default function | Writing `isOk()` where k6 wants the function `isOk` |
| 3 | `03_objects.js` | Objects, spread (`...`) and destructuring | Changing shared headers through a shallow copy |
| 4 | `04_arrays.js` | `map`, `filter`, `find`, `reduce`; picking an item per VU | Using the result of `find` without checking it |
| 5 | `05_strings_json.js` | Template literals, `JSON.stringify`, `res.json()` | Posting an object and silently sending a form |
| 6 | `06_modules.js` | `import`/`export`: built-in, local file, remote URL | Expecting Node.js modules (`require`, `node_modules`) |
| 7 | `07_async_await.js` | Promises, `await`, `Promise.all` with `http.asyncRequest` | Forgetting `await` and holding a promise |
| 8 | `08_errors.js` | HTTP errors are not exceptions; `try/catch`; `fail()` | A script that throws every iteration and still exits 0 |
| 9 | `09_closures_init_vs_vu.js` | Init code vs VU code; each VU has its own globals | Counting in a global variable; copying data into every VU |
| 10 | `10_optional_chaining.js` | `?.` and `??` for bodies that may be missing | `Cannot read property of undefined` under load |
| 11 | `11_classes.js` | A class as an API client that keeps the token | Passing tokens and headers by hand through every call |
| 12 | `12_random_dates.js` | Random think time, unique ids, dates, a weighted choice | Assuming random means unique |

Notes for the recording:

- `08_errors.js` prints one `script exception` on purpose and still exits with code 0. That is
  the point of the script.
- `10_optional_chaining.js` reports one failed check on purpose (the request without a token).
- `06_modules.js` and `12_random_dates.js` download `k6-utils` from `jslib.k6.io` on first run;
  k6 caches it afterwards.
- `07_async_await.js`: QuickPizza answers in about a millisecond on localhost, so the sequential
  and parallel timings look the same. Say so; do not claim a speed-up that is not on screen.
- k6 is not Node.js and not a browser: there is no `fs`, no `fetch`, no `window`, and npm packages
  work only if they are pure JavaScript and bundled.
