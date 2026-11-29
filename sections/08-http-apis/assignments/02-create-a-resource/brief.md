# Assignment 8.2: Create a resource

After lesson 8.5 (the full flow).

## Goal
Write `my-rating.js`: a logged-in user orders a pizza and creates a **rating** for it.
The rating is the resource you create. Its `pizza_id` must come from the order response (correlation).

## Requirements
1. In `setup()`: register one user and log in (`POST /api/users`, then `POST /api/users/token/login`).
   Return the token so the default function receives it.
2. In the default function, with the header `Authorization: Token <token>`:
   - `POST /api/pizza` with `{ "mustBeVegetarian": true }`. Read `pizza.id` from the response.
   - `POST /api/ratings` with `{ "stars": <1-5>, "pizza_id": <that id> }`.
3. Take the number of stars from the environment variable `STARS`, default `4`.
4. Checks:
   - the order answers `200` and the pizza is vegetarian
   - the rating answers `201`
   - the rating has an `id`
   - the rating's `pizza_id` equals the pizza you ordered, and `stars` equals what you sent
5. Run 3 VUs for 10 seconds with 1 second of think time between the two calls.
6. Thresholds: `checks` rate above 99%, `http_req_failed` below 1%.

## How to run
```
k6 run my-rating.js
k6 run -e STARS=5 my-rating.js
```

## Questions to answer for yourself
- Why is the login in `setup()` and not in the default function?
- All VUs share one token here. When would that be wrong for a real test?

Solution: `solution.js` in this folder (answers to the questions are in its comments).
