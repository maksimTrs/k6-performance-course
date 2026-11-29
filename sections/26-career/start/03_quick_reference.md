# Quick reference: the k6 APIs and JavaScript you used

Everything below appeared in this course, on k6 v2.4. For the full page of any API, ask k6 itself:
`k6 x docs` lists the topics, `k6 x docs http get` shows one function, `k6 x docs search threshold`
searches. The twelve small scripts in `03_js_for_k6/` show the JavaScript again, one idea per file.

## The shape of a script

```js
import http from 'k6/http';                 // imports
const BASE_URL = __ENV.BASE_URL || '...';   // init code: once per VU, open() only here
export const options = { /* load + thresholds */ };
export function setup() { return {}; }      // once, before the load
export default function (data) {}           // one iteration, again and again
export function teardown(data) {}           // once, at the end
export function handleSummary(data) {}      // the end-of-test report
```

## Requests (k6/http)

| Call | What it does |
|---|---|
| `http.get(url, params)` | GET; waits for the answer, returns a Response |
| `http.post(url, body, params)` | POST; stringify JSON bodies yourself |
| `http.put / patch / del / request` | the other methods; `request` takes the method as text |
| `http.batch([...])` | several requests in parallel |
| `http.asyncRequest(...)` | returns a Promise; use `await` |
| `params` | `{ headers, tags: { name }, timeout, responseCallback }` |
| `http.expectedStatuses(201, 400)` | which statuses count as success |

## The response

| Field | What it holds |
|---|---|
| `res.status` | the status code, a number |
| `res.body` | the body, as text |
| `res.json('pizza.name')` | parse JSON; a path picks one value, `list.#` counts |
| `res.headers['Content-Type']` | header values, names written Like-This |
| `res.timings.duration` | milliseconds for this one request |

## Pass and fail

| API | What it does |
|---|---|
| `check(res, { 'name': (r) => ... })` | records true or false per name; never stops the test |
| `thresholds: { checks: ['rate>0.99'] }` | the pass or fail rule; crossed = exit code 99 |
| `'http_req_duration{name:pizza}': ['p(95)<500']` | a threshold on one tag |
| `{ threshold: 'p(95)<500', abortOnFail: true }` | stop the test early when it is crossed |
| `fail('message')` | end this iteration with an error |
| `exec.test.abort('message')` | end the whole test; exit code 108 |

## Shaping the load

| Option or API | What it does |
|---|---|
| `vus`, `duration`, `iterations` | users at once, how long, total runs (shared) |
| `stages: [{ duration, target }]` | ramp users up and down |
| `scenarios: { name: { executor, exec } }` | several kinds of user in one test |
| `constant-arrival-rate`, `ramping-arrival-rate` | an open model: a fixed rate of new iterations |
| `sleep(seconds)` | think time; seconds, not milliseconds |
| `group('name', () => { ... })` | names a step of the journey |

## Data and metrics

| API | What it does |
|---|---|
| `open('./data/users.csv')` | read a file; init code only |
| `new SharedArray('name', () => [...])` | one read-only copy for all VUs (k6/data) |
| `__ENV.NAME`, `__VU`, `__ITER` | environment values, VU number, iteration number |
| `exec.vu.idInTest`, `exec.scenario.iterationInTest` | unique numbers for picking data (k6/execution) |
| `new Trend / Counter / Rate / Gauge('name')` | your own metrics, filled with `.add(value)` (k6/metrics) |
| `randomIntBetween`, `randomItem`, `uuidv4` | helpers from jslib.k6.io k6-utils |
| `textSummary(data, {...})` | the standard text report, for handleSummary (jslib k6-summary) |

## The browser (k6/browser, all async)

| Call | What it does |
|---|---|
| `const page = await browser.newPage()` | open a tab |
| `await page.goto(url)` | load a page |
| `page.locator('css')`, `page.getByRole(...)` | find an element; then `await ...click()` |
| `await page.close()` | always, in `finally` |

## The JavaScript

| Idiom | Remember |
|---|---|
| `const` / `let` | const by default; never var |
| `===` | strict comparison; `__ENV` values are strings: `Number(...)` |
| `` `${BASE_URL}/api/pizza/${id}` `` | template literals build URLs |
| `{ ...JSON_HEADERS, Authorization }` | spread copies an object |
| `(r) => r.status === 200` | arrow function; with braces it needs `return` |
| `JSON.stringify(obj)` / `JSON.parse(text)` | object to text and back |
| `for (const x of list)`, `map`, `filter`, `find` | find can return undefined |
| `async` / `await`, `Promise.all([...])` | await every promise |
| `import x from` / `import { x } from` | default without braces, named with braces |

## The command line

| Command | What it does |
|---|---|
| `k6 run script.js` | run a test |
| `-e NAME=value` | your own setting, read from `__ENV` |
| `--vus 5 --iterations 20` | override options (flags beat everything) |
| `--once`, `--scenario name` | one quick iteration; only the named scenarios |
| `--http-debug=full --http-debug-redact` | show every request, with credentials masked |
| `-o opentelemetry --tag testid=...` | send metrics out, tag the run |
| `npx tsc --noEmit` | type-check TypeScript; k6 never does |
| `k6 x docs <topic>` | the k6 documentation, in the terminal |
