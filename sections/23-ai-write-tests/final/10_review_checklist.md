# Reviewing AI scripts: the eight mistakes

Every mistake below has two runnable files in `10_mistakes/`: `mN_*_flawed.js` is the script as an assistant
typically writes it, `mN_*_fixed.js` is the correction. All sixteen were run on k6 v2.4.0; the numbers in the
last column are from those runs (`RUNLOG.md`). Six of the eight flawed scripts exit with code 0.

| # | Mistake | How to spot it in review | What the flawed run shows | Fix |
|---|---|---|---|---|
| 1 | Wrong executor: VUs used for a request rate | The requirement has "per second" and the options have `vus` | Asked 20/s, got 10/s when the server took 2 s; exit 0 | `constant-arrival-rate` + `dropped_iterations` threshold |
| 2 | No think time | No `sleep` in the default function | 5 "users" sent 8,228 requests per second | Random `sleep` between steps |
| 3 | Shared or duplicate test data | `users[0]`, a literal username, `JSON.parse(open())` without `SharedArray` | 7 of 8 registrations rejected | `SharedArray` + `exec.scenario.iterationInTest` |
| 4 | Hard-coded secrets and URLs | A password or token string in the file; a full URL literal | Password printed in the log; exit 0 | `k6/secrets` + `--secret-source`, `__ENV.BASE_URL` |
| 5 | No correlation: recorded tokens and ids | Long literals in headers; numeric ids in paths or bodies | 401 on the cart, 404 on the order (SlowShop) | Read each value from the response that made it |
| 6 | A test that cannot fail | `check()` but no `thresholds` | 100% of checks failed; exit 0 | Thresholds on `checks`, `http_req_failed`, a percentile |
| 7 | An API that does not exist | A function you do not recognise; an old import path | `TypeError` per iteration, 0 requests; exit 0; the MCP tool says `valid: true` | Look it up (`k6 x docs`), add `http_reqs: ['count>=N']` |
| 8 | A metric series per URL | An id inside a URL with no `name` tag; a threshold on a full URL | 22 different `name` values for 2 endpoints; the threshold had no data and passed | `tags: { name: 'GET /api/ratings/{id}' }` |

## The review, in this order
1. **Target.** Which host does it hit? Is it one you own? (AI defaults to public demo sites.)
2. **Shape.** Does the executor match the sentence in the requirement: users (closed) or a rate (open)?
3. **Realism.** Think time, unique data, a login per user and not per iteration.
4. **Dynamic values.** Search for long literals and numbers in paths and bodies.
5. **Pass/fail.** Is there a threshold for wrong answers, failed requests and slow requests? Would the run fail
   if the script sent nothing at all?
6. **Names.** One `name` tag per route. Do the threshold selectors match a tag that is really set?
7. **APIs.** Any call you cannot find with `k6 x docs`?
8. **Secrets.** Any credential in the file, the log line or the prompt?

Then run it and read three things, never only the summary flag: the THRESHOLDS block, the exit code
(`echo $?`), and `level=error` lines.

## Why "it validated" is not a review
`validate_script` runs the script once and reports `valid: true` when k6 exits 0. k6 exits 0 when an iteration
throws. We saved the proof in `ai/reference/k6-mcp/call_validate_bad_api.json`: a script calling the
non-existent `http.fetch` returns `"valid": true`, `"ready_to_run": true`, and labels the TypeError a
"Network connectivity issue". The assistant sees a green flag unless it reads `stderr`.
