# Section 5 assignment: the numbers from the course build box

Your numbers will differ. These are here so you can tell "different machine" from "something is wrong".
Build box: 16 vCPU, k6 v2.4.0, target `quickpizza-limited` (1 CPU, 256 MB) on port 3343, restarted before
every run. Full output: `../RUNLOG.md`.

## Part 1: baseline

| Test | p95 | Request rate | Errors |
|---|---|---|---|
| `01_smoke.js` | 97 ms | 2.9 req/s | 0 % |
| `02_load.js` (50 VUs) | 98 ms | 36 req/s average over the run, about 50 req/s during the hold | 0 % |

Five times the load-test p95 is about 490 ms, rounded to 500 ms. That is `P95_LIMIT_MS` in
`solution_find_limit.js`.

## Part 2: three breakpoint runs (`solution_find_limit.js`)

| Run | Stopped after (s) | Rate when stopped (req/s) | Errors (%) | p95 (ms) | Dropped iterations |
|---|---|---|---|---|---|
| 1 | 54 | 98 | 0.00 | 697 | 36 |
| 2 | 56 | 101 | 0.03 | 612 | 39 |
| 3 | 56 | 101 | 0.03 | 577 | 29 |

All three were stopped by the response-time rule, not by errors. Exit code 99 each time.

## Part 3: confirmation (`solution_confirm.js`)

70 % of the lowest stop rate (98) is about 69 req/s. The run recorded here used a rounder, more cautious
60 req/s for one minute:

| Rate | p95 | Errors | Dropped iterations | Result |
|---|---|---|---|---|
| 60 req/s | 103 ms | 0 % | 0 | pass, exit code 0 |

## The five-line note

1. QuickPizza on one CPU stops meeting a 500 ms p95 at about 100 pizza requests per second.
2. 60 requests per second is confirmed safe: p95 103 ms, no errors, no dropped iterations.
3. Response time gave out first. Errors were still at 0.03 % or less when the p95 rule fired.
   (With the looser 1 s rule of `05_breakpoint.js` the errors rule fires too, at 110 to 130 req/s.)
4. `docker stats` showed the container at its cap, about 100 % of one CPU, at the limit.
5. Three runs gave 98, 101 and 101 req/s with this script, and 110 and 130 req/s with `05_breakpoint.js`.
   Quote a range, or the lowest value, never one run.

## Answers to the questions

1. The limit is a request rate, so the test must control the request rate. With VUs the rate falls when the
   server slows down (each VU waits for its reply), so the load eases off just as the system reaches its limit.
2. A threshold is evaluated over all data so far. In the first seconds there are few samples and one slow
   request can push p95 over the line. `delayAbortEval` waits until the numbers mean something.
3. No. Exit code 99 means a threshold was crossed, and crossing it is the purpose of a breakpoint test. The
   result is the rate at which it happened. In a pipeline this test needs its own handling (Section 18).
4. Measured on the build box: almost nothing. With 2 CPUs the same test stopped at 130 and 142 req/s, with 4
   CPUs at 122, and with no cap (16 cores) at 138. The container never used much more than one core. The
   application log shows the requests failing at "Storing recommendation in catalog", the step that saves each
   pizza. The limit is that step, not CPU. More hardware does not help when the bottleneck is something the
   requests have to share. Finding out which thing is the subject of the bottleneck section.
