# Section 21 assignment: your first results in Grafana Cloud

needs-owner-account: this task needs your own free Grafana Cloud account.
Time: about 30 minutes. Target: QuickPizza on `http://localhost:3333`.

## Task
1. Log in: `k6 cloud login` (token + stack). Show the result with `k6 cloud login -s`.
2. List your projects and note the id of the default project: `k6 cloud project list`.
3. Write `cloud_smoke.js`:
   - 5 VUs for 1 minute against QuickPizza (`/api/quotes` and `POST /api/pizza`), every request with a `name` tag.
   - thresholds: errors under 1 percent, p95 under 500 ms.
   - `options.cloud` with a test name and the project id read from `K6_PROJECT_ID`.
4. Run it with `k6 cloud run --local-execution cloud_smoke.js`. Open the link k6 prints.
5. Run it a second time with `-e INJECT_DELAY=0.8`. In the cloud UI, compare the two runs.
6. `k6 cloud test list` must now show your test.

## Check yourself
- The first run is green in the cloud, the second is marked failed, and `echo $?` printed 99 after it.
- The test list shows ONE test with two runs (same name), not two tests.
- Nothing was run with plain `k6 cloud run`: QuickPizza on localhost cannot be reached from the cloud.

## Cost
About 5 VUs x 1 minute x 2 runs, roughly 0.17 VU hours. Check the current free allowance on
https://grafana.com/pricing/ before you start.
