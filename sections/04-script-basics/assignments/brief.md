# Section 4 assignment: script the pizza recommendation call

Time: 30 to 45 minutes. You need QuickPizza running on `http://localhost:3333` (lesson 3.6).

## The task

Write `pizza_recommendation.js` (or `.ts`) from an empty file. It asks QuickPizza for a pizza and proves the
answer is right.

The call, from `apps/quickpizza/API_CHEATSHEET.md`:

```
POST http://localhost:3333/api/pizza
Authorization: Token abcdef0123456789
Content-Type: application/json

{"maxCaloriesPerSlice": 700, "mustBeVegetarian": true, "maxNumberOfToppings": 4, "minNumberOfToppings": 2}
```

## Requirements

1. The base URL comes from `__ENV.BASE_URL`, with `http://localhost:3333` as the default.
2. `setup()` calls `GET /ready`. If the status is not 200, stop the test with a clear message
   (`exec.test.abort`).
3. Options in the script: 3 VUs for 15 seconds.
4. Each iteration sends the POST above. Remember what lesson 4.8 showed about the body.
5. Checks, each with a clear name:
   - the status is 200
   - the `Content-Type` header contains `application/json`
   - the pizza has a name (a non-empty string)
   - the pizza is vegetarian (`vegetarian` is `true` in the reply)
   - `calories` is a number greater than 0
   - every ingredient has `vegetarian: true`
6. If the status check fails, log the status and the first 100 characters of the body with `console.error`.
   Do not log on success.
7. A random think time between 1 and 3 seconds after the request.
8. A threshold that fails the test when fewer than 99 % of the checks pass.

## Prove it

Run these and note what you see.

| Command | What you should see |
|---|---|
| `k6 run --once pizza_recommendation.js` | 1 iteration, all 6 checks pass |
| `k6 run pizza_recommendation.js; echo $?` | about 20 to 25 iterations, exit code 0 |
| `k6 run --vus 1 --iterations 2 --http-debug=full --http-debug-redact pizza_recommendation.js` | the JSON body in the request, `Authorization: ***REDACTED***` |
| `k6 run -e BASE_URL=http://localhost:9 pizza_recommendation.js; echo $?` | the abort message from `setup()`, no iterations, a non-zero exit code |

## Questions to answer in a comment at the bottom of your file

1. Which wins when you run `K6_VUS=5 k6 run --vus 2 pizza_recommendation.js`, and why?
2. Your script has 6 checks and the application starts returning `500` for one request in ten.
   Without requirement 8, what would the exit code be?
3. With 3 VUs and a think time of 1 to 3 seconds, about how many requests per second does your test send?

## Stretch goals

- Read the restrictions from environment variables (`-e VEGETARIAN=false`) with sensible defaults.
- Write it in TypeScript with an interface for the reply and run `npx tsc --noEmit`.
- Add a second request, `GET /api/pizza/{id}`, using the id from the first reply, and check both pizzas have
  the same name.

The solution is `solution.js` in this folder. Try for at least 20 minutes before you open it.
