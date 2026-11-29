# Section 18 assignment: one script that a pipeline can trust

Time: about 30 minutes. Target: QuickPizza on `http://localhost:3333`.

## Task
Write `gate.sh`, the single command a CI server will call. It must:

1. Create `results/` and `results/history/` (k6 does not create folders).
2. Run `ci/tests/smoke.js` with a test id (`TESTID`, default `local-<timestamp>`).
3. Save k6's exit code before doing anything else.
4. Append one line to `results/history/runs.csv`: time, test id, exit code, p95 in ms
   (read p95 from `results/summary.json`).
5. Print one clear sentence for exit code 0, for 99, and for anything else.
6. Retry once, and only when the code was 99. Print the word `FLAKY` if the retry passes.
7. Exit with the final k6 exit code.

## Check yourself
| Command | Expected exit code | Expected message |
|---|---|---|
| `./gate.sh` | 0 | passed |
| `INJECT_DELAY=0.8 ./gate.sh` | 99 | two failures, real regression |
| `BASE_URL=http://localhost:1 ./gate.sh` | 99 | every request fails, so `http_req_failed` crosses |
| `K6_SCRIPT=missing.js ./gate.sh` | 255 | not a threshold failure, no retry |

After three runs `results/history/runs.csv` has three lines.

## Hints
- `$?` is replaced by every command, including `echo`. Copy it into a variable on the next line.
- Do not pipe k6 into `tee` without `set -o pipefail`.
- Python is fine for reading one number out of JSON: `python3 -c 'import json; ...'`.
