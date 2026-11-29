# Section 13: Outputs and reports

Target: QuickPizza on `http://localhost:3333`. All commands are run from `sections/13-reports/final/`.
Every lesson reports on the same small workload (`lib/workload.js`: browse, order, checkout; 5 VUs, 25 s).
Knobs: `-e ERROR_EVERY=20` plants a 503 on every 20th checkout, `-e CHECKOUT_DELAY=0.13` fakes a slower build.
Python lessons need `pip install -r requirements.txt` (pandas, matplotlib). Sample outputs are in `../samples/`.

| ref | title | class | file | run command | what the viewer sees |
|---|---|---|---|---|---|
| 13.1 | Reading results like an engineer: what to look at first | demo | `01_reading_results.js` | `k6 run -e ERROR_EVERY=20 01_reading_results.js` | A summary read in a fixed order (execution, errors, thresholds, tail, per endpoint). The planted 503s show up as about 2.5 % failed and make the checkout average (about 93 ms) LOWER than its median (101 ms): failed requests are fast. Exit code 99. |
| 13.2 | The built-in web dashboard and HTML report export | demo | `02_web_dashboard.sh` | `bash 02_web_dashboard.sh` | `K6_WEB_DASHBOARD=true` serves the live dashboard on :5665 (curl answers 200 at `/ui/`); `K6_WEB_DASHBOARD_EXPORT` writes one self-contained HTML file; the same with `--out web-dashboard=export=…`. On camera: open http://localhost:5665 during the run, then open the exported file. |
| 13.3 | Summary modes and the JSON summary | demo | `03_summary_modes.sh` | `bash 03_summary_modes.sh` | `compact`, `full` (adds a block per scenario), `disabled`; `--summary-trend-stats` with p(99) and p(99.9); `--summary-export` classic JSON and the new `--new-machine-readable-summary` layout side by side. |
| 13.4 | handleSummary: custom text, JSON, JUnit | code | `04_handle_summary.js` | `k6 run -e ERROR_EVERY=20 04_handle_summary.js` | One run writes `summary.txt`, `summary.json`, `junit.xml` (6 test cases, 2 failures) and prints a one-line `SUMMARY requests=… p95=… errors=…`. |
| 13.5 | HTML report with k6-reporter | code | `05_k6_reporter.js` | `k6 run -e ERROR_EVERY=20 05_k6_reporter.js` | `k6-reporter.html` from benc-uk/k6-reporter 3.0.4: thresholds, checks and metric tables on one static page. |
| 13.6 | Raw JSON and CSV output; analysing with Python | code | `06_analyze_raw.py` | `k6 run --out json=../samples/raw.json.gz --out csv=../samples/raw.csv.gz -e ERROR_EVERY=20 01_reading_results.js` then `python3 06_analyze_raw.py ../samples/raw.csv.gz --png ../samples/timeline.png` | Percentiles per endpoint including p99, a 2-second timeline (rps, p95, error %), and `timeline.png`. Same numbers from the JSON file. |
| 13.7 | Comparing two runs: baseline vs candidate | code | `07_compare_runs.py` | see the docstring: two runs, then `python3 07_compare_runs.py ../samples/baseline.json ../samples/candidate.json --md ../samples/compare.md` | A table (baseline, candidate, change, verdict) and `VERDICT: REGRESSION in 2 metric(s)`; exit code 1. Comparing a file with itself gives exit 0. |
| 13.8 | Is the difference real? Run-to-run noise and repeat runs | code | `08_noise_study.py` | `python3 08_noise_study.py run --label baseline --runs 5` (again for `rerun`, and for `candidate --env CHECKOUT_DELAY=0.105`), then `… compare baseline rerun` and `… compare baseline candidate` | Five values per label, mean, sd, CV; a permutation test. Same build twice: "NOT PROVEN". A 5 % slower checkout: "REAL". See RUNLOG for the numbers. |
| 13.9 | The one-page report for managers (template) | code | `09_manager_report.py` + `09_manager_report.template.html` | `python3 09_manager_report.py ../samples/summary.json --title "QuickPizza checkout" --chart ../samples/timeline.png --out ../samples/manager-report.html --pdf` | One A4 page: verdict banner, four numbers, targets in plain words (Met / Missed), the chart, what it means, what we recommend. HTML and PDF. |
| 13.10 | Common mistakes when reading results | theory | none | none | Slide lesson. Suggested list, each one shown earlier in this section with a real number: averages hide the tail (13.1); fast errors improve response times (13.1); a p99 from 60 samples (13.6); a threshold on an empty tag passes (12.7); one run compared with one run (13.8); `true` means FAILED in `--summary-export` thresholds (13.3); the dashboard is gone when the test ends (13.2); `--summary-mode=disabled` also disables the export and handleSummary (13.3, 13.8). |
| extra | Practice task (optional, the section has a quiz) | assignment | `../assignments/brief.md`, `../assignments/solution.sh` | `bash solution.sh` | The whole chain: run, compare, 5+5 repeat runs, manager report. |

Lesson count: 6 code, 3 demo, 1 theory. (13.1 is a reading lesson: its file is short on purpose, the time goes
into the output. 13.5 is also short: two typed blocks, one import and one handleSummary.)

## Samples (`../samples/`, all produced by the runs in RUNLOG.md)
`web-dashboard-report.html`, `summary-full.txt`, `summary-export.json`, `summary-export-new.json`, `summary.txt`,
`summary.json`, `junit.xml`, `k6-reporter.html`, `raw.csv.gz`, `raw.json.gz`, `timeline.png`, `analysis.txt`,
`baseline.json`, `candidate.json`, `compare.md`, `noise/*.json`, `noise.txt`, `manager-report.html`, `manager-report.pdf`.

## Things the instructor should know before recording
- The sample manager report takes its numbers from `summary.json` (the 13.4 run) and its chart from `timeline.png`
  (the 13.6 run). Two runs of the same test: for a real report, produce both from ONE run
  (`--out csv=...` on the `04_handle_summary.js` run).
- Run 13.7 and 13.8 when nothing else is loading the target. On the shared box one baseline run was hit by
  another agent's test and the comparison was meaningless (kept in RUNLOG.md as the example of why 13.8 exists).
- `handleSummary` and `--summary-export` still use the CLASSIC data shape by default in k6 2.4.
  `--new-machine-readable-summary` switches both to the new shape. k6-reporter 3.0.4 and all Python tools here
  read the classic shape; k6-reporter crashes on the new one (`Cannot read property 'checks' of undefined`).
- `textSummary` from `jslib.k6.io/k6-summary/0.1.0` prints the pre-v1 summary layout, not the new
  "TOTAL RESULTS" layout. It is still the only ready-made way to print a summary from `handleSummary`.
- The web dashboard answers `307` on `/` and `200` on `/ui/`.
- CSV timestamps are whole seconds unless `K6_CSV_TIME_FORMAT=rfc3339_nano` is set.
