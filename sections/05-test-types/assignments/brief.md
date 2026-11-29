# Section 5 assignment: find QuickPizza's breaking point on your laptop

Time: 45 to 60 minutes. This is the first assignment where your numbers will differ from everybody else's.
That is the point of it.

## Set up

Start the one-CPU copy of QuickPizza. It is a separate target that you can overload and restart freely.

```bash
cd apps/quickpizza
docker compose --profile limited up -d
curl -i http://localhost:3343/ready
```

All commands below use `-e BASE_URL=http://localhost:3343`. Never point a breakpoint test at an address you do
not own.

## Part 1: a baseline (10 minutes)

1. Run the smoke test: `k6 run -e BASE_URL=http://localhost:3343 sections/05-test-types/final/01_smoke.js`.
   It must be green before you continue.
2. Run the load test (`02_load.js`) the same way. Write down the p95 of `http_req_duration` and the
   `http_reqs` rate. This is your "healthy" reference.

## Part 2: find the limit (20 minutes)

Write `find_limit.js`. Start from `05_breakpoint.js` and change it so that:

1. It uses `ramping-arrival-rate`, from 10 to 400 requests per second over 4 minutes.
2. "Broken" is defined by YOUR baseline: abort when p95 is above five times the load-test p95 from part 1
   (round it to a sensible number), or when more than 1 % of requests fail.
3. Both thresholds use `abortOnFail: true` and `delayAbortEval: '10s'`.
4. The request is `POST /api/pizza`, with a check on the status. No sleep.
5. `handleSummary` prints the rate at which the test stopped, the error percentage, the p95 and the number of
   dropped iterations.

Restart the application before each run so every run starts clean: `docker restart quickpizza-limited`.

Run it **three times** and fill in the table.

| Run | Stopped after (s) | Rate when stopped (req/s) | Errors (%) | p95 (ms) | Dropped iterations |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |

## Part 3: confirm it (15 minutes)

A breakpoint test overshoots: k6 stops a little after the limit. Take 70 % of your lowest "rate when stopped".
Write `confirm.js` with a `constant-arrival-rate` scenario at that rate for 1 minute and the load-test
thresholds (p95 under 500 ms, errors under 1 %). In a second terminal run `docker stats quickpizza-limited`
while it runs.

- If it passes: that rate is a capacity number you can defend.
- If it fails: lower the rate by 10 % and run again until it passes.

## What to hand in (to yourself)

A short note, five lines at most:

1. The breakpoint: "QuickPizza on one CPU stops meeting its targets at about ___ requests per second."
2. The safe rate you confirmed, and the p95 at that rate.
3. What gave out first: response time or errors?
4. What `docker stats` showed for CPU at the limit.
5. How much the three runs differed, and what that says about quoting one run as "the" limit.

## Questions

1. Why does this test use an arrival-rate executor and not `stages` with VUs?
2. Why is `delayAbortEval` needed?
3. Your test aborted with exit code 99. Did the test fail?
4. What do you expect to change with two CPUs instead of one? Write your guess down, then try it:
   `docker update --cpus 2 quickpizza-limited && docker restart quickpizza-limited`. Put it back with `--cpus 1`.

The solution files are `solution_find_limit.js` and `solution_confirm.js`, with the numbers measured on the
course build box in `solution_notes.md`.
