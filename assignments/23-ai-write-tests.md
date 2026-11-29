# Section 24: Generate, review, fix

A hands-on task for this section: generate, review, fix. Instructions, a question to answer and the solution are included.

About 60 minutes.

## Instructions

Time: 45 to 60 minutes. You need k6 v2.4, QuickPizza on `http://localhost:3333`, and any AI assistant
(the steps name Claude Code; the review works the same for any tool, or with no tool: see step 1b).

### 1. Generate

1a. In a project where you ran `k6 x agent init claude-code`, ask for this, word for word:

Write a k6 load test for the QuickPizza ratings feature. 30 ratings per second for 20 seconds.
Users log in, get a pizza and rate it.

Save the answer as `generated.js`. Do not improve the prompt yet.
1b. No assistant? Use `assignments/ai_generated_ratings_test.js`. It is a script we wrote to look like a typical
first answer. It contains six of the eight mistakes from lesson 23.10.

### 2. Review

Fill in one row per mistake. Write the line number and one sentence. "Not present" is a valid answer.

| # 
| Mistake 
| Line(s) 
| Evidence 
|

|---|---|

| 1 
| Wrong executor 
|  
|  
|

| 2 
| No think time 
|  
|  
|

| 3 
| Shared test data 
|  
|  
|

| 4 
| Hard-coded secrets or URL 
|  
|  
|

| 5 
| No correlation 
|  
|  
|

| 6 
| Cannot fail 
|  
|  
|

| 7 
| Invented or outdated API 
|  
|  
|

| 8 
| URL used as metric name 
|  
|  
|

Then run it and write down: requests per second you got, the exit code, any `level=error` line.

### 3. Fix

Produce `fixed.js` that:
- holds 30 iterations per second for 20 seconds and proves it (no dropped iterations);
- fails with a non-zero exit code if answers are wrong, requests fail, the rating request's p95 is above
  300 ms, or fewer than 500 requests are sent;
- has no credential and no host name outside `__ENV` defaults or a secret source;
- uses one `name` tag per route.

### 4. Second prompt

Rewrite the prompt so the assistant gets it right the first time. Use the four parts from
`ai/prompts/README.md` (goal, facts, rules, proof). Generate again and review again. Count the mistakes.

### Hand in

The filled table, `fixed.js`, the THRESHOLDS block of its run, both prompts, and one paragraph: which mistakes
did the better prompt remove, and which ones did you still have to catch yourself?
Solution: `assignments/solution/` (review table, `fixed.js`, the improved prompt).

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/23-ai-write-tests/assignments/` (ai_generated_ratings_test.js, brief.md, solution, users.json).
