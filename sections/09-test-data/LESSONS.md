# Section 9: Test data

Target: the shared **QuickPizza** on `http://localhost:3333`. Lesson 9.8 uses its own throwaway Postgres 16 on port
`18132` (`./helpers/pg-start.sh`), never the SlowShop database. All commands run from `sections/09-test-data/final/`.
Verified on k6 **v2.4.0**; real output is in `RUNLOG.md`.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 9.1 | Environment variables and `.env` per environment | code | `01_env_vars_config.js` + `config/{local,ci,staging}.json`, `env/*.env.example`, `run-env.sh` | `k6 run 01_env_vars_config.js`; `k6 run -e TARGET_ENV=ci 01_env_vars_config.js`; `./run-env.sh ci 01_env_vars_config.js`; `k6 run -e TARGET_ENV=prod 01_env_vars_config.js` | One line stating what the run resolved to (`environment=ci baseUrl=... vus=5 duration=10s p95<500ms`); VUs, duration and threshold change with the environment; an unknown environment stops before the test with a clear message (exit 107) |
| 9.2 | Random strings, random items, unique users (`k6-utils`) | code | `02_random_helpers.js` | `k6 run 02_random_helpers.js` | Sample output of `randomString`, `randomIntBetween`, `randomItem`, `uuidv4`; six users registered with unique names; a different order and a weighted star rating per iteration |
| 9.3 | JSON files and SharedArray: why memory matters | code | `03_sharedarray_json.js` (+ generator `make_big_users_json.js`) | `k6 run -e ROWS=100000 make_big_users_json.js`, then `/usr/bin/time -v k6 run -e MODE=plain 03_sharedarray_json.js` and `-e MODE=shared` | Measured peak memory with 20 VUs and a 14 MB file of 100,000 users: **3.47 GB plain vs 293 MB SharedArray** (1 VU plain: 342 MB). Also `Cannot assign to read only property 'city'` when a script tries to change shared data |
| 9.4 | CSV files with papaparse | code | `04_csv_papaparse.js` + `data/users.csv` | `k6 run 04_csv_papaparse.js` | 10 rows loaded, a quoted value with a comma parsed correctly (`"Jo, the second"`), users registered in `setup()` (201 or 400, both expected), login and rating with the CSV columns, 100 checks green |
| 9.5 | One row per VU: `execution.vu.idInTest`, `scenario.iterationInTest` | code | `05_unique_data_per_vu.js` | `k6 run 05_unique_data_per_vu.js` | Scenario `sticky`: each VU keeps one row for every iteration. Scenario `once`: 20 rows taken by 4 VUs, each exactly once (the counting command prints `20 rows were used 1 time(s)`) |
| 9.6 | Creating test data in setup, cleaning in teardown | code | `06_setup_teardown_data.js` | `k6 run 06_setup_teardown_data.js` | `setup created 5 users for run <id>`, 50 ratings created by the VUs, `teardown removed 50 ratings`; the threshold is scoped to `{stage:test}` so setup and teardown requests do not count |
| 9.7 | Secrets: secret sources, never in the repo | code | `07_secrets.js` + `secrets/local.secrets.example`, `secrets/README.md` | `cp secrets/local.secrets.example secrets/local.secrets`; `k6 run --secret-source=file=secrets/local.secrets 07_secrets.js`; `k6 run --secret-source=mock=qp_password=Typed-On-The-Cli-1,api_key=abc 07_secrets.js`; `k6 run 07_secrets.js` | `the password is: ***SECRET_REDACTED***` while the login with that password succeeds and the server receives the real header; redaction also holds in `--http-debug=full`; with no source the test aborts (exit 108) |
| 9.7 extra | The leak a secret source prevents | demo | `07b_env_var_leak.js` | `k6 run --http-debug -e QP_PASSWORD=Local-Only-Pizza-Pw-42 07b_env_var_leak.js` (then add `--http-debug-redact`) | The password in clear text in the console line and in the request header; with `--http-debug-redact` the header is masked but the `console.log` still leaks |
| 9.8 | Seeding a database for a realistic test | code | `08_seed_database.js` (+ `../helpers/pg-start.sh`, `../helpers/seed.sql`) | `../helpers/pg-start.sh`; `k6 run -e CUSTOMERS=1000 08_seed_database.js`; `k6 run -e CUSTOMERS=100000 08_seed_database.js`; `k6 run -e CUSTOMERS=100000 -e INDEX=on 08_seed_database.js` | k6 downloads the SQL extension by itself; 2,000,000 orders seeded in about 6 s with `generate_series`; the same query: **avg 1.8 ms on 20k rows, 89 ms on 2M rows, 2.4 ms with the index** (custom Trend `order_lookup_ms`) |

## Assignment (`assignments/01-thousand-unique-users/`)

| Ref | Files | Run | Result |
|---|---|---|---|
| A9.1 1,000 unique users from a CSV | `brief.md`, `make_users_csv.js`, `solution.js`, `ANSWERS.md` | `k6 run make_users_csv.js && k6 run solution.js` | 1,000 iterations, `users_registered count==1000`, `checks rate==1`, `http_req_failed rate==0`. A second run with the same file fails all three thresholds (exit 99): the data is consumed |

## Facts confirmed by running (k6 v2.4.0)

- jslib versions used: `k6-utils/1.6.0`, `papaparse/5.1.1`.
- `handleSummary` can write data files (used by both generators), so no Node or Python is needed for test data.
- SharedArray elements are frozen: assignment throws `TypeError: Cannot assign to read only property`.
- `exec.vu.idInTest` is unique across all scenarios of a test, so one scenario's VUs are not numbered 1..N.
- Secrets: flag `--secret-source`, sources `file`, `mock`, `url` (and `cloud`); API `import secrets from 'k6/secrets'`, `await secrets.get(name)`, `secrets.source(name).get(name)`. Named source syntax `--secret-source=file=name=ci,filename=path` works.
- The `file` source accepts **no comment lines** (`parsing "...", needs =`).
- A rejected `secrets.get` only ends the iteration and k6 exits 0, so the lesson wraps it and calls `exec.test.abort` (exit 108).
- `import sql from 'k6/x/sql'` + `k6/x/sql/driver/postgres` resolve automatically (xk6-sql v1.2.4, driver v0.3.3); no manual xk6 build.
