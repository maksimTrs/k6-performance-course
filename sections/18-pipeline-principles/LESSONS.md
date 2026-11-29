# Section 18: k6 in pipelines: principles

Target for every script: QuickPizza on `http://localhost:3333`. Run commands from `sections/18-pipeline-principles/final/`.
All files were run on the build box with k6 v2.4.0; outputs are in `RUNLOG.md`.

| ref | title | class | file | run command | what the viewer sees |
|---|---|---|---|---|---|
| 18.1 | Exit codes: 0, 99, 107 and friends | code | `final/01_exit_codes.js` (+ helper `01_exit_codes_run_all.sh`, not typed) | `./01_exit_codes_run_all.sh` ; single mode: `MODE=threshold k6 run 01_exit_codes.js; echo $?` | A table of 19 situations with the real exit code of each: 0 (pass, failed check, exception in an iteration), 99 threshold, 100/101 setup/teardown timeout, 104 bad config, 105 Ctrl+C, 106 REST port busy, 107 script exception, 108 `exec.test.abort`, 110 `exec.test.fail`, 255 file not found / bad flag, and a pipe that turns 99 into 0 until `set -o pipefail`. 97 and 98 are explained, not produced (cloud only). |
| 18.2 | What to run where: smoke on every PR, load nightly, soak weekly | code | `final/02_what_runs_where.js` | `k6 run -e TRIGGER=pull_request 02_what_runs_where.js` ; `k6 run -e TRIGGER=nightly -e TIME_SCALE=0.02 02_what_runs_where.js` | The setup log line `trigger=nightly -> test type=load, stages=[...]`; the same script takes a different shape and different thresholds per trigger; an unknown trigger stops with exit code 107. |
| 18.3 | Ephemeral test environments with Docker Compose in CI | code | `final/03_ephemeral_env.sh` + `final/03_compose.ci.yaml` | `./03_ephemeral_env.sh` ; `INJECT_DELAY=0.8 ./03_ephemeral_env.sh` | Compose creates a network, the app, a readiness container and k6; the test runs with no host port; exit code 0 then 99; afterwards `docker ps -a` shows nothing left and `results/ephemeral/` holds the summary, JUnit file and app log. |
| 18.4 | Storing results and trends | code | `final/04_store_results.js` + `final/04_trend.py` | `mkdir -p results/history; TESTID=build-101 GIT_COMMIT=abc k6 run 04_store_results.js` (x4, last with `INJECT_DELAY=0.6`) ; `python3 04_trend.py results/history` | One small JSON record per run; a trend table where build-104 shows `NO` and `+400%` against the median; `history.csv`; the error k6 prints when the folder is missing. |
| 18.5 | Keeping gates from flaking | code | `final/05_stable_gates.js` + `final/05_retry_once.sh` | `k6 run 05_stable_gates.js` ; `k6 run -e INJECT_DELAY=0.8 05_stable_gates.js` ; `k6 run -e BREAK=1 -e DURATION=60s 05_stable_gates.js` ; `./05_retry_once.sh` | Thresholds listed per scenario tag; a real regression gives 99; a dead app stops after about 6 s instead of 65 s (`abortOnFail`); the retry script prints `passed on the first attempt`, `failed twice ... real regression`, or `not a threshold failure, no retry`. |

Assignment: `assignments/brief.md`, solution `assignments/solution/gate.sh` (run on the box, see RUNLOG).

Lesson count: 5 code, 0 theory.
