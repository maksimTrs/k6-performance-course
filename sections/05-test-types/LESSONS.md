# Section 5: Smoke, load, stress, spike, breakpoint, soak

Seven code lessons, one theory lesson, one assignment. One user journey (read the quotes, order a pizza) is
used by every file; only the load shape and the thresholds change.

Run commands assume you are in `sections/05-test-types/final/`. Stress, spike and breakpoint are run against
the one-CPU QuickPizza on port 3343 (`cd apps/quickpizza && docker compose --profile limited up -d`): a
separate target that can be overloaded and restarted without disturbing anything on port 3333. Durations are "lesson size" (30 s to 4 min); each file says what a
real run would use.

All numbers below were measured on the build box (k6 v2.4.0, 2026-11-18) and are in `RUNLOG.md`.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 5.1 | Smoke test: theory then k6 | code | `final/01_smoke.js` | `k6 run 01_smoke.js; echo $?` | 3 VUs for 30 s, three green thresholds, exit code 0 |
| 5.2 | Load test with stages: ramp up, hold, ramp down | code | `final/02_load.js` | `k6 run 02_load.js` | VUs climbing to 50, holding 1 min, falling; thresholds green |
| 5.3 | Stress test | code | `final/03_stress.js` | `k6 run -e BASE_URL=http://localhost:3343 03_stress.js` | a staircase 50, 100, 200 VUs; on the 200 step the container CPU reaches 100 %, p95 for the run ends at 993 ms and 70 pizza requests fail (0.44 %); thresholds still green |
| 5.4 | Spike test | code | `final/04_spike.js` | `k6 run -e BASE_URL=http://localhost:3343 04_spike.js` | 10 to 300 VUs in 5 s, 30 s at the top, then recovery at 10 VUs; 258 failed pizzas (2.86 %), p95 1.32 s, inside the 10 % rule |
| 5.5 | Breakpoint test: find the limit, abort on threshold | code | `final/05_breakpoint.js` | `k6 run -e BASE_URL=http://localhost:3343 05_breakpoint.js; echo $?` | the rate ramping; k6 aborting after 50 to 60 s at 110 to 130 req/s (two runs); the BREAKPOINT REPORT; exit code 99 |
| 5.6 | Soak test: memory leaks and slow degradation | code | `final/06_soak.js` | `k6 run 06_soak.js` (4 min); real: `k6 run -e HOLD=4h 06_soak.js`; second terminal `docker stats quickpizza` | separate p95 lines for `phase:early` (98 ms) and `phase:late` (101 ms); container memory 8 MB before, 13 MB after |
| 5.7 | Which test, when: a decision table | theory | `final/07_which_test_when.md` | - | the table: question, test type, shape, length |
| 5.8 | One config file, six test types: loading profiles from JSON | code | `final/08_profiles.js` (+ `08_profiles.json`, `08_profiles.quick.json`) | `k6 run 08_profiles.js`; `k6 run -e PROFILE=load 08_profiles.js`; `k6 run -e PROFILE=typo 08_profiles.js` | the scenario named after the profile; `Unknown PROFILE "typo". Use one of: smoke, load, stress, spike, breakpoint, soak` |
| - | Assignment: find QuickPizza's breaking point on your laptop | assignment | `assignments/brief.md`, `solution_find_limit.js`, `solution_confirm.js`, `solution_notes.md` | in the brief | three breakpoint runs, then a confirmation run at 70 % |

## The load shapes used

| Test | Shape in the file | A real run |
|---|---|---|
| Smoke | 3 VUs, 30 s | 1 to 5 VUs, 30 s to 3 min |
| Load | 0 to 50 VUs in 30 s, hold 1 min, down in 30 s | ramp 5 min, hold 20 to 60 min |
| Stress | steps of 50, 100, 200 VUs, 30 s each, 30 s down | steps of 5 to 10 min |
| Spike | 10 VUs, jump to 300 in 5 s, hold 30 s, back to 10 for 30 s | same shape, recovery watched for minutes |
| Breakpoint | 10 to 310 requests per second over 150 s, abort on threshold | slower ramp, 10 to 30 min |
| Soak | 25 VUs, hold 3 min (`HOLD` env var) | hold 4 to 12 hours |

With this journey (two requests, two 1 s pauses) N VUs send about N requests per second, half of them pizza
orders.

## Notes for the recording

- 5.5 uses `ramping-arrival-rate`, which Section 6 explains. The file says so and treats it as "a ramp in
  requests per second". A breakpoint test built on VUs would ease off as the server slows down, which is the
  opposite of what the test needs. See the syllabus note in the report.
- 5.5 replaces the default summary with a short report through `handleSummary`. To see the normal summary,
  run `08_profiles.js` with `PROFILE=breakpoint`.
- 5.3 and 5.4 ended green on the build box but visibly degraded (failed pizza orders, p95 near or above 1 s).
  On a slower machine they may end red. Either way it is a finding, not a broken lesson; the file comments
  say how to read it.
- The limit of the pizza endpoint (110 to 140 req/s) did not change with 2, 4 or 16 CPUs. The cap keeps the
  target separate and makes saturation visible; it is not what creates the limit. Numbers in `RUNLOG.md`.
- 5.6: QuickPizza has no memory leak, so the soak run is flat. The lesson shows the technique (early against
  late). The leak itself is demonstrated on SlowShop (`memory_leak` fault) in the bottleneck section.
- 5.8: `08_profiles.quick.json` holds the six shapes compressed to seconds and capped at 20 VUs. It exists to
  try the script and to show `PROFILES_FILE`; it is what the automated check runs.
- Shared machines: the default `BASE_URL` is port 3333. On the build box other work uses that instance, so
  the recorded runs use 3343 (limited) or a private copy.
