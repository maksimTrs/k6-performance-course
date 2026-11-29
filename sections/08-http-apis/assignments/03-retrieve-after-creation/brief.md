# Assignment 8.3: Retrieve after creation (and clean up)

After lesson 8.12 (expected statuses and responseCallback).

## Goal
Write `my-lifecycle.js` that walks one rating through its whole life and proves every step
by reading it back: create, retrieve, change, retrieve again, delete, confirm it is gone.

## Requirements
1. Each VU registers and logs in **once** and keeps its own token for all its iterations
   (a variable outside the default function, as in lesson 8.4).
2. Per iteration:
   1. `POST /api/ratings` `{ stars: 5, pizza_id: 1 }` gives `201`. Keep the new `id`.
   2. `GET /api/ratings/{id}` gives `200` and the same `id`, `stars: 5`, `pizza_id: 1`.
   3. `PATCH /api/ratings/{id}` `{ stars: 1 }` gives `200`.
   4. `GET /api/ratings/{id}` again: `stars` is now `1` and `pizza_id` is still `1`.
   5. `DELETE /api/ratings/{id}` gives `204`.
   6. `GET /api/ratings/{id}` gives `404`.
3. All requests to `/api/ratings/{id}` must share one `name` tag, so the summary does not get
   one series per id.
4. The final `404` is the correct result. Mark it as expected so it does **not** count in
   `http_req_failed`.
5. Run 2 VUs, 5 iterations each.
6. Thresholds: `checks` rate must be exactly 100% (`rate==1`) and `http_req_failed` must be
   exactly 0% (`rate==0`).

## How to run
```
k6 run my-lifecycle.js
```

## What "done" looks like
Exit code 0, 10 iterations, `http_req_failed 0.00%`, and one `name` value for the id URLs.
If `http_req_failed` shows about 15%, you forgot requirement 4.

Solution: `solution.js` in this folder.
