# Assignment 8.1: Make a POST

After lesson 8.2 (POST: register a user).

## Goal
Write `my-post.js` that registers a new QuickPizza user with one POST request and proves it worked.

## Requirements
1. Target `http://localhost:3333`, taken from `__ENV.BASE_URL` with that value as the default.
2. `POST /api/users` with a JSON body `{ "username": ..., "password": ... }`.
   The username must be different on every iteration (max 32 characters).
3. Send the `Content-Type: application/json` header.
4. Checks:
   - the status is `201`
   - the response has a numeric `id` greater than 0
   - the response `username` equals the one you sent
5. Run it with 2 VUs and 3 iterations each (`per-vu-iterations`, or `--vus 2 --iterations 6`).
   All 6 registrations must succeed.

## Stretch
Send the same user a second time and check that the API answers `400` with the error text `username already taken`.

## How to run
```
k6 run my-post.js
```

## What "done" looks like
`checks_succeeded 100%` and 6 iterations. With the stretch goal `http_req_failed` shows 50%: the six
duplicate attempts are counted as failed requests. Lesson 8.12 shows how to mark them as expected.

Solution: `solution.js` in this folder.
