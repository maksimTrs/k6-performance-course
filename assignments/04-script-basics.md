# Section 5: Script the pizza recommendation call

A hands-on task for this section: script the pizza recommendation call. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

Time: 30 to 45 minutes. You need QuickPizza running on `http://localhost:3333` (lesson 3.6).

### The task

Write `pizza_recommendation.js` (or `.ts`) from an empty file. It asks QuickPizza for a pizza and proves the
answer is right.
The call, from `apps/quickpizza/API_CHEATSHEET.md`:

```
POST http://localhost:3333/api/pizza
Authorization: Token abcdef0123456789
Content-Type: application/json

{"maxCaloriesPerSlice": 700, "mustBeVegetarian": true, "maxNumberOfToppings": 4, "minNumberOfToppings": 2}

```

### Requirements

- The base URL comes from `__ENV.BASE_URL`, with `http://localhost:3333` as the default.
- `setup()` calls `GET /ready`. If the status is not 200, stop the test with a clear message
   (`exec.test.abort`).
- Options in the script: 3 VUs for 15 seconds.
- Each iteration sends the POST above. Remember what lesson 4.8 showed about the body.
- Checks, each with a clear name:
- the status is 200
- the `Content-Type` header contains `application/json`
- the pizza has a name (a non-empty string)
- the pizza is vegetarian (`vegetarian` is `true` in the reply)
- `calories` is a number greater than 0
- every ingredient has `vegetarian: true`
- If the status check fails, log the status and the first 100 characters of the body with `console.error`.
   Do not log on success.
- A random think time between 1 and 3 seconds after the request.
- A threshold that fails the test when fewer than 99 % of the checks pass.

### Prove it

Run these and note what you see.

| Command 
| What you should see 
|

|---|---|

| `k6 run --once pizza_recommendation.js` 
| 1 iteration, all 6 checks pass 
|

| `k6 run pizza_recommendation.js; echo $?` 
| about 20 to 25 iterations, exit code 0 
|

| `k6 run --vus 1 --iterations 2 --http-debug=full --http-debug-redact pizza_recommendation.js` 
| the JSON body in the request, `Authorization: ***REDACTED***` 
|

| `k6 run -e BASE_URL=http://localhost:9 pizza_recommendation.js; echo $?` 
| the abort message from `setup()`, no iterations, a non-zero exit code 
|

### Questions to answer in a comment at the bottom of your file

- Which wins when you run `K6_VUS=5 k6 run --vus 2 pizza_recommendation.js`, and why?
- Your script has 6 checks and the application starts returning `500` for one request in ten.
   Without requirement 8, what would the exit code be?
- With 3 VUs and a think time of 1 to 3 seconds, about how many requests per second does your test send?

### Stretch goals

- Read the restrictions from environment variables (`-e VEGETARIAN=false`) with sensible defaults.
- Write it in TypeScript with an interface for the reply and run `npx tsc --noEmit`.
- Add a second request, `GET /api/pizza/{id}`, using the id from the first reply, and check both pizzas have
  the same name.

The solution is `solution.js` in this folder. Try for at least 20 minutes before you open it.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/04-script-basics/assignments/` (brief.md, solution.js).
