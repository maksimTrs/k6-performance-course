# Section 4: k6 script basics

Ten code lessons and one assignment. Run commands assume you are in `sections/04-script-basics/final/` with
QuickPizza on `http://localhost:3333`. Every file takes `-e BASE_URL=...` to point elsewhere.
All ten files and the solution were run on k6 v2.4.0 on the build box; output in `RUNLOG.md`.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 4.1 | The four lifecycle stages: init, setup, default, teardown | code | `final/01_lifecycle.js` | `k6 run 01_lifecycle.js` | `init:` lines for VU 0, 1, 2 and VU 0 again; one `setup:`; four `default:` lines; one `teardown:` |
| 4.2 | Options: vus, duration, iterations | code | `final/02_options.js` | `k6 run 02_options.js`; `k6 run --vus 5 --iterations 20 02_options.js` | `iterations=50 http_reqs=50 rate=5.0/s vus_max=5`, then `iterations=20` |
| 4.3 | Options from the CLI, env vars and config file; which one wins | code | `final/03_options_precedence.js` (+ `03_config.json`) | four commands in the file header | `effective options: vus=2`, then `vus=2 ... userAgent=k6-course/1.0` with the config file, `vus=3` with `K6_VUS=3`, `vus=4` with `--vus 4` |
| 4.4 | GET requests and reading the response | code | `final/04_get_requests.js` | `k6 run 04_get_requests.js` | status, content type, duration, parsed quotes, `401` without a token, three doughs, `32 toppings`, `400 Unknown ingredient "pineapple"` |
| 4.5 | Checks: validating status, body, headers | code | `final/05_checks.js` | `k6 run 05_checks.js` | six named checks with ticks, `checks_succeeded 100.00% 60 out of 60` |
| 4.6 | Why a failed check does not fail the test | code | `final/06_failed_checks.js` | `k6 run --no-thresholds 06_failed_checks.js; echo $?` then `k6 run 06_failed_checks.js; echo $?` | 80 % checks passed and exit code `0`; then the same run with `✗ 'rate>0.99'` and exit code `99` |
| 4.7 | Sleep and think time; random think time | code | `final/07_sleep_think_time.js` | `k6 run 07_sleep_think_time.js`; `k6 run -e THINK=none 07_sleep_think_time.js` | `http_reqs=28 rate=2.3/s` against `http_reqs=42320 rate=4230.4/s` with the same 5 VUs |
| 4.8 | Debugging: `--http-debug`, redacting secrets, console.log | code | `final/08_debugging.js` | five commands in the file header | `400 invalid character 'm'...`; the form-encoded body in `--http-debug=full`; `Authorization: ***REDACTED***` with `--http-debug-redact` |
| 4.9 | `--once` and `--scenario`: run one thing without editing the file | code | `final/09_once_and_scenario.js` | five commands in the file header | 2 scenarios; `--scenario order` runs 1; a wrong name errors with the list of names; `--once` alone errors; `--once --scenario order` runs `1 iterations shared among 1 VUs` |
| 4.10 | TypeScript scripts with no build step | code | `final/10_typescript.ts` | `k6 run 10_typescript.ts`; `npx tsc --noEmit` | the `.ts` file running directly, three checks green; tsc catching a planted typo that `k6 run` only warns about |
| - | Assignment: script the pizza recommendation call | assignment | `assignments/brief.md`, `assignments/solution.js` | `k6 run --once solution.js`; `k6 run solution.js` | six checks green, about 24 iterations, exit code 0; a clear abort when the app is down (exit 108) |

## Facts confirmed by running (k6 v2.4.0)

- Option precedence, weakest to strongest: `--config` file, script `options`, `K6_*` environment variables,
  CLI flags. Merging is per option: the config file's `userAgent` survived while its `vus` lost to the script.
- `exec.test.options` shows the merged options; a plain `vus`/`duration` test appears as
  `scenarios.default` (`vus`, `duration`).
- Init code runs once per VU and additional times shown as VU 0 (four in the 2-VU run: before the test, for
  setup, for teardown, and for the summary).
- `--no-thresholds` gives exit code 0 for a run that exits 99 with thresholds on.
- `--http-debug` prints headers only; `--http-debug=full` adds bodies; `--http-debug-redact` prints
  `Authorization: ***REDACTED***`.
- Passing an object as the POST body sends `maxNumberOfToppings=3&mustBeVegetarian=true` (form encoding) even
  with a JSON `Content-Type`; QuickPizza answers `400`.
- `--scenario nope` fails with `scenario "nope" not found; available scenarios: browse, order` (exit 104).
- `--once` with more than one scenario fails with `--once can run only with a single scenario, but got:
  browse, order` (exit 104). `--once --scenario order` runs it as 1 shared iteration for 1 VU.
- A `.ts` file runs with no flags. k6 strips types and does not type-check: a misspelt option (`durration`)
  produces only the warning `There were unknown fields in the options exported in the script`, and the run
  continues. `npx tsc --noEmit` (TypeScript 7.0.2, `@types/k6` 2.3.1) reports it as TS2561.
- `exec.test.abort()` in `setup()` ends the run with exit code 108.

## Notes for the recording

- 4.6: run with `--no-thresholds` first, then without, instead of typing the thresholds block later. Same
  file, two outcomes.
- 4.8: the bug (object as body) is in the file on purpose. Show the `400`, then find it with `--http-debug=full`.
- 4.9 previews `scenarios`, which Section 6 covers in full. The file keeps it to two `constant-vus` scenarios.
- 4.10: `npx tsc --noEmit` needs `@types/k6`, `typescript` and a `tsconfig.json` in the project
  (`sections/03-installing/final/03_tsconfig.json`).

## Lane 3 note (2026-11-19)

4.10 (new 5.10): `final/` now also holds `tsconfig.json`, `package.json` and `10b_options_typo.ts`; they are copied to `start/`. In `start/`: `npm install` (off camera), then `npx tsc --noEmit` reports TS2561 for `10b_options_typo.ts` only, and `k6 run --once 10b_options_typo.ts` only warns. File headers carry no lesson numbers.
