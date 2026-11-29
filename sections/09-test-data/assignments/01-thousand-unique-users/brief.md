# Assignment 9.1: 1,000 unique users from a CSV

After lesson 9.6.

## Goal
Register exactly 1,000 different users in QuickPizza, each one taken from a CSV file,
each row used exactly once, and prove that no row was used twice and none was skipped.

## Part 1: the data file
Create `users-1000.csv` with a header and 1,000 rows:
```
username,password
load_<runid>_0001,<password>
...
load_<runid>_1000,<password>
```
- Usernames must be unique in the file and at most 32 characters.
- They must also be unique across runs, because QuickPizza refuses a name that already exists.
  Put a run id in the name (the solution uses the time in base 36).
- Use any tool you like. The solution generates the file with k6 itself:
  `k6 run make_users_csv.js`.

## Part 2: the test
Write `register-1000.js`:
1. Load the CSV once for all VUs: `SharedArray` + papaparse (`header: true`, `skipEmptyLines: true`).
2. Stop in the init context with a clear error if the file does not have exactly 1,000 rows.
3. Scenario: `shared-iterations`, 20 VUs, 1,000 iterations, `maxDuration: '2m'`.
4. Each iteration takes the row at `exec.scenario.iterationInTest`, registers that user
   (`POST /api/users`, expect `201`) and logs in with it (`POST /api/users/token/login`, expect `200`).
5. Count successful registrations in a custom `Counter` named `users_registered`.
6. Thresholds:
   - `users_registered`: `count==1000`
   - `checks`: `rate==1`
   - `http_req_failed`: `rate==0`

## Why this proves uniqueness
QuickPizza answers `400 username already taken` for a duplicate. If any row were used twice,
one registration would fail, `users_registered` would stop below 1,000 and the test would exit
with code 99. A thousand `201` answers means a thousand different rows.

## Check yourself
- Run it a second time **without** regenerating the file. What happens, and why?
- Change the executor to `per-vu-iterations` with 20 VUs x 50 iterations. Which index
  expression gives every iteration its own row now?
- What would `users[exec.vu.idInTest % users.length]` do in this test?

## How to run
```
k6 run make_users_csv.js
k6 run register-1000.js
```

Solution: `make_users_csv.js` and `solution.js` in this folder; answers in `ANSWERS.md`.
