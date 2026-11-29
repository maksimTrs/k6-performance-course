# Section 6: Find QuickPizza's breaking point on your laptop

A hands-on task for this section: find QuickPizza's breaking point on your laptop. Instructions, a question to answer and the solution are included.

About 60 minutes.

## Instructions

Time: 45 to 60 minutes. This is the first assignment where your numbers will differ from everybody else's.
That is the point of it.

### Set up

Start the one-CPU copy of QuickPizza. It is a separate target that you can overload and restart freely.

```
cd apps/quickpizza
docker compose --profile limited up -d
curl -i http://localhost:3343/ready

```

All commands below use `-e BASE_URL=http://localhost:3343`. Never point a breakpoint test at an address you do
not own.

### Part 1: a baseline (10 minutes)

- Run the smoke test: `k6 run -e BASE_URL=http://localhost:3343 sections/05-test-types/final/01_smoke.js`.
   It must be green before you continue.
- Run the load test (`02_load.js`) the same way. Write down the p95 of `http_req_duration` and the
   `http_reqs` rate. This is your "healthy" reference.

### Part 2: find the limit (20 minutes)

Write `find_limit.js`. Start from `05_breakpoint.js` and change it so that:

- It uses `ramping-arrival-rate`, from 10 to 400 requests per second over 4 minutes.
- "Broken" is defined by YOUR baseline: abort when p95 is above five times the load-test p95 from part 1
   (round it to a sensible number), or when more than 1 % of requests fail.
- Both thresholds use `abortOnFail: true` and `delayAbortEval: '10s'`.
- The request is `POST /api/pizza`, with a check on the status. No sleep.
- `handleSummary` prints the rate at which the test stopped, the error percentage, the p95 and the number of
   dropped iterations.

Restart the application before each run so every run starts clean: `docker restart quickpizza-limited`.
Run it **three times** and fill in the table.

| Run 
| Stopped after (s) 
| Rate when stopped (req/s) 
| Errors (%) 
| p95 (ms) 
| Dropped iterations 
|

|---|---|

| 1 
|  
|  
|  
|  
|  
|

| 2 
|  
|  
|  
|  
|  
|

| 3 
|  
|  
|  
|  
|  
|

### Part 3: confirm it (15 minutes)

A breakpoint test overshoots: k6 stops a little after the limit. Take 70 % of your lowest "rate when stopped".
Write `confirm.js` with a `constant-arrival-rate` scenario at that rate for 1 minute and the load-test
thresholds (p95 under 500 ms, errors under 1 %). In a second terminal run `docker stats quickpizza-limited`
while it runs.

- If it passes: that rate is a capacity number you can defend.
- If it fails: lower the rate by 10 % and run again until it passes.

### What to hand in (to yourself)

A short note, five lines at most:

- The breakpoint: "QuickPizza on one CPU stops meeting its targets at about ___ requests per second."
- The safe rate you confirmed, and the p95 at that rate.
- What gave out first: response time or errors?
- What `docker stats` showed for CPU at the limit.
- How much the three runs differed, and what that says about quoting one run as "the" limit.

### Questions

- Why does this test use an arrival-rate executor and not `stages` with VUs?
- Why is `delayAbortEval` needed?
- Your test aborted with exit code 99. Did the test fail?
- What do you expect to change with two CPUs instead of one? Write your guess down, then try it:
   `docker update --cpus 2 quickpizza-limited && docker restart quickpizza-limited`. Put it back with `--cpus 1`.

The solution files are `solution_find_limit.js` and `solution_confirm.js`, with the numbers measured on the
course build box in `solution_notes.md`.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/05-test-types/assignments/` (brief.md, solution_confirm.js, solution_find_limit.js, solution_notes.md).

## Section 5 assignment: the numbers from the course build box

Your numbers will differ. These are here so you can tell "different machine" from "something is wrong".
Build box: 16 vCPU, k6 v2.4.0, target `quickpizza-limited` (1 CPU, 256 MB) on port 3343, restarted before
every run. Full output: `../RUNLOG.md`.

### Part 1: baseline

| Test 
| p95 
| Request rate 
| Errors 
|

|---|---|

| `01_smoke.js` 
| 97 ms 
| 2.9 req/s 
| 0 % 
|

| `02_load.js` (50 VUs) 
| 98 ms 
| 36 req/s average over the run, about 50 req/s during the hold 
| 0 % 
|

Five times the load-test p95 is about 490 ms, rounded to 500 ms. That is `P95_LIMIT_MS` in
`solution_find_limit.js`.

### Part 2: three breakpoint runs (`solution_find_limit.js`)

| Run 
| Stopped after (s) 
| Rate when stopped (req/s) 
| Errors (%) 
| p95 (ms) 
| Dropped iterations 
|

|---|---|

| 1 
| 54 
| 98 
| 0.00 
| 697 
| 36 
|

| 2 
| 56 
| 101 
| 0.03 
| 612 
| 39 
|

| 3 
| 56 
| 101 
| 0.03 
| 577 
| 29 
|

All three were stopped by the response-time rule, not by errors. Exit code 99 each time.

### Part 3: confirmation (`solution_confirm.js`)

70 % of the lowest stop rate (98) is about 69 req/s. The run recorded here used a rounder, more cautious
60 req/s for one minute:

| Rate 
| p95 
| Errors 
| Dropped iterations 
| Result 
|

|---|---|

| 60 req/s 
| 103 ms 
| 0 % 
| 0 
| pass, exit code 0 
|

### The five-line note

- QuickPizza on one CPU stops meeting a 500 ms p95 at about 100 pizza requests per second.
- 60 requests per second is confirmed safe: p95 103 ms, no errors, no dropped iterations.
- Response time gave out first. Errors were still at 0.03 % or less when the p95 rule fired.
   (With the looser 1 s rule of `05_breakpoint.js` the errors rule fires too, at 110 to 130 req/s.)
- `docker stats` showed the container at its cap, about 100 % of one CPU, at the limit.
- Three runs gave 98, 101 and 101 req/s with this script, and 110 and 130 req/s with `05_breakpoint.js`.
   Quote a range, or the lowest value, never one run.

### Answers to the questions

- The limit is a request rate, so the test must control the request rate. With VUs the rate falls when the
   server slows down (each VU waits for its reply), so the load eases off just as the system reaches its limit.
- A threshold is evaluated over all data so far. In the first seconds there are few samples and one slow
   request can push p95 over the line. `delayAbortEval` waits until the numbers mean something.
- No. Exit code 99 means a threshold was crossed, and crossing it is the purpose of a breakpoint test. The
   result is the rate at which it happened. In a pipeline this test needs its own handling (Section 18).
- Measured on the build box: almost nothing. With 2 CPUs the same test stopped at 130 and 142 req/s, with 4
   CPUs at 122, and with no cap (16 cores) at 138. The container never used much more than one core. The
   application log shows the requests failing at "Storing recommendation in catalog", the step that saves each
   pizza. The limit is that step, not CPU. More hardware does not help when the bottleneck is something the
   requests have to share. Finding out which thing is the subject of the bottleneck section.
