# Section 10 assignment: add a test to the framework

You have a working framework in `/framework`. Add one new test to it **without copying any existing code**.

## The journey

A returning QuickPizza user reviews their ratings:

1. register and log in (a new user per iteration, from `data/`)
2. ask for a pizza and rate it with 4 stars
3. read their own ratings (`GET /api/ratings`) and check that the rating from step 2 is in the list
4. delete all their ratings (`DELETE /api/ratings`, answers 204)
5. read the ratings again and check that the list is empty

## Rules

- The client already has `ratings()` and `deleteRatings()`. Do not add URLs anywhere else.
- Write the journey as a flow: `flows/ratings.flow.ts`. Use `expectOk`, `expectStatus` and `think`.
- Write the test: `tests/ratings.test.ts`. It may contain only `options` and a default function.
- Add one threshold that only this test needs: `GET /api/ratings` p95 under 300 ms. Use the `name` tag.
- It must run under any profile: `make run TEST=tests/ratings.test.ts PROFILE=load TIME_SCALE=0.05`.
- `make check` must pass (types, lint, format).

## Done when

- `make run TEST=tests/ratings.test.ts` passes every threshold with the smoke profile.
- Your test file is under 20 lines.
- You did not write `http.` or `localhost` anywhere.

## Think about

Step 5 passes even if step 4 did nothing and the user never had a rating. Which check in the journey protects you from that?

The solution is in `solution/`. It imports the framework with relative paths so it runs from this folder:
`k6 run solution/ratings.test.ts`.
