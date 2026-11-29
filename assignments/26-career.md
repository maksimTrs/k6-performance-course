# Section 27: Prove it out loud, and translate one plan

A hands-on task for this section: prove it out loud, and translate one plan. Instructions, a question to answer and the solution are included.

About 30 minutes.

## Instructions

Two parts. Part 1 takes about 30 minutes, part 2 about 30 minutes.

### Part 1: five answers with your own numbers

Pick five questions from `final/01_interview_questions.md`: one each from groups B, C, D, E and I.
For each one:

- Answer out loud in under 90 seconds. Record yourself (a phone is fine).
- The answer must contain at least one fact from YOUR course work: a number from a run, the name
   of a script you wrote, or what a dashboard showed. "In the SlowShop stress test my p95 on the
   product list went from ... to ..." counts. "Percentiles are important" does not.
- Listen once. Write down one thing to cut and one thing that was missing.

Deliverable: `my_answers.md` with, per question, the evidence you used (file, run or screenshot)
and your two notes. `assignments/solution/answers_example.md` shows the format.

### Part 2: translate this JMeter fragment to k6

A colleague gives you this description of a JMeter plan:

- Thread Group: 5 threads, ramp-up 5 seconds, loop count 4.
- HTTP Request Defaults: `localhost`, port `3333`.
- HTTP Request: `GET /api/doughs` with a Header Manager `Authorization: Token ${token}`
  (the token comes from a property, `-Jtoken=abcdef0123456789`).
- JSON Extractor: `$.doughs[0].name` into `doughName`.
- Response Assertion: response code is 200.
- Duration Assertion: 300 ms.
- Uniform Random Timer: 500 to 1500 ms.

Write `translate_fragment.js` so that:

- it performs exactly 20 iterations in total (5 x 4),
- the five users do not all start at the same instant,
- the run FAILS (non-zero exit code) if the response code check ever fails or if p95 of the
  request is 300 ms or more,
- the token and base URL can be changed from the command line.

Check yourself: `k6 run translate_fragment.js` shows `iterations: 20`, all thresholds green, exit
code 0. Then run it with `-e TOKEN=` (empty) ... what happens, and why does the exit code change?
Solution: `assignments/solution/translate_fragment.js`.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/26-career/assignments/` (brief.md, solution).
