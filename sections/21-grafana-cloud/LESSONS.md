# Section 21: Grafana Cloud k6

**Every lesson in this section is `needs-owner-account`.** Nothing here was run against Grafana Cloud:
the build box has no account and no token (by rule). What WAS verified on the box with k6 v2.4.0:
`--help` of every command used, the "not logged in" behaviour and exit code of each cloud command,
that every script loads (`k6 inspect`), that `options.cloud` is parsed as written, that `-e` values travel
in the archive, and a local dry run of every script against QuickPizza. See `RUNLOG.md`.

Commands (k6 v2, all checked with `--help`): `k6 cloud login` (`--token`, `--stack`, `-s`, `-r`), `k6 cloud run`,
`k6 cloud run --local-execution` (`--no-archive-upload`, `--no-cloud-logs`), `k6 cloud project list [--json]`,
`k6 cloud test list [--project-id N] [--json]`, `k6 cloud load-zone list [--json]`, `k6 cloud upload`.
Environment: `K6_CLOUD_TOKEN`, `K6_CLOUD_STACK_ID`, `K6_CLOUD_PROJECT_ID`.

| ref | title | class | file | run command | what the viewer sees | verified without account |
|---|---|---|---|---|---|---|
| 21.1 | Free account, stack, token, `k6 cloud login` | install, needs-owner-account | `final/01_account_token_login.install.md` | `k6 cloud login` ; `k6 cloud login -s` | Token and stack stored; `-s` shows token, stack-id, stack-url, default-project-id. | `k6 cloud --help`, `k6 cloud login --help`, `k6 cloud login -s` (all `<not set>`) |
| 21.2 | `k6 cloud run` and load zones | code, needs-owner-account | `final/02_cloud_run_load_zones.js` | `k6 cloud load-zone list` ; `k6 cloud run -e BASE_URL=https://<your public app> 02_cloud_run_load_zones.js` | Test runs from two load zones, 50/50; results split by `load_zone`. | `k6 inspect` shows the distribution; archive carries `-e BASE_URL`; local dry run exit 0; no BASE_URL -> 107; no login -> 255 |
| 21.3 | `k6 cloud run --local-execution` | code, needs-owner-account | `final/03_local_execution.js` | `k6 cloud run --local-execution 03_local_execution.js` | Load from the laptop against localhost, live results in the cloud UI. | local dry run exit 0; `projectID` only set when `K6_PROJECT_ID` is given |
| 21.4 | Projects and the test list from the CLI | code, needs-owner-account | `final/04_projects_and_tests.sh` | `./04_projects_and_tests.sh` | Tables of projects, tests and load zones; `projects.json`. | guard path: "Not logged in", exit 2; `--help` of the three list commands |
| 21.5 | Reading the cloud report; Cloud Insights | demo, needs-owner-account | `final/05_report_tour.js` | `k6 cloud run --local-execution 05_report_tour.js` | A report with groups, a partly failing check, a custom Trend and one red threshold; then the Insights tab. | local dry run: exit 99 from the one strict threshold, check at about 17-19 % |
| 21.6 | Best-practice warnings | code, needs-owner-account | `final/06_best_practice_warnings.js` (+ helper `06_count_urls.sh`) | `k6 cloud run --local-execution -e MODE=bad 06_best_practice_warnings.js` then `-e MODE=good` | The "too many URLs" style warning on the bad run and none on the good run. | the cause, measured locally: 620 distinct request names (bad) vs 1 (good) vs 1 (`http.url` template) |
| 21.7 | Cloud vs self-hosted: cost and when each fits | theory + small code | `final/07_vuh_estimate.py` | `python3 07_vuh_estimate.py --included-vuh <from pricing page> --price-per-vuh <from pricing page>` | VU hours per month for the course's test plan (411.7), which test eats the budget. | script run; the VUh formula was read from the Grafana billing docs on 2026-11-18. Prices are NOT in the file. |
| 21.8 | Scheduling and alerts | demo (UI only), needs-owner-account | none | in the Grafana Cloud UI | A schedule on a saved test and an alert/notification on a failed run. | nothing: UI only, no CLI command exists for it in k6 v2.4 (`k6 cloud --help` lists login, run, upload, project, test, load-zone) |

Assignment: `assignments/brief.md`, solution `assignments/solution/cloud_smoke.js` (local dry run only).

Lesson count: 1 install, 4 code, 2 demo (one with a script), 1 theory with a small script. All needs-owner-account.
