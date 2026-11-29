# Section 10: A k6 framework

Lesson files are in `final/`; the recording copies in `start/` are generated (`python tools/make_starter.py sections/10-framework`).
The real framework is `/framework`. Each lesson builds a small version of one piece and points at the full one.
All commands run inside `sections/10-framework/final` unless a folder is named. QuickPizza must be up on port 3333.
Once per machine, for lessons 10.5 to 10.7: `npm install` (in `final/`).

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 10.1 | Folder layout: tests, flows, clients, data, config | code | `01_folder_layout.ts` | `k6 run 01_folder_layout.ts` | A 30 s smoke run (2 VUs) of a new test written only with framework pieces: six green checks (register, login, recommend pizza), the shared thresholds from `config/` in the summary, no URL in the test. The folder tree of `/framework` in the header comment. |
| 10.2 | Modules: local, remote (jslib), and why not npm directly | code | `02_modules.ts` | `k6 run 02_modules.ts` then `k6 deps 02_modules.ts` | 3 iterations pass. `k6 deps` lists the local file, the jslib URL and the built-in modules, with "Custom Build Required: no". Then the instructor uncomments the `zod` import, uses `z`, and k6 stops with `The moduleSpecifier "zod" couldn't be recognised as something k6 supports`. |
| 10.3 | Shared thresholds and profiles | code | `03_thresholds_profiles.ts` (reads `/framework/config/profiles.json`) | `k6 run 03_thresholds_profiles.ts`; `k6 inspect -e PROFILE=breakpoint 03_thresholds_profiles.ts`; `k6 run -e PROFILE=nope 03_thresholds_profiles.ts` | Smoke by default (30 s). `k6 inspect` prints the breakpoint scenario and its abortOnFail thresholds without sending a request. A wrong profile name stops in the init stage with `Unknown PROFILE "nope". Known: smoke, load, stress, spike, breakpoint, soak`. |
| 10.4 | Environment config in one place | code | `04_environment_config.ts` | `k6 run 04_environment_config.ts`; `k6 run -e ENV=ci 04_environment_config.ts`; `k6 run -e ENV=prod 04_environment_config.ts` | The setup line `environment "local" -> quickpizza at http://localhost:3333`, one green check. `ENV=prod` fails at once with `Unknown ENV "prod". Known: local, docker, ci`. |
| 10.5 | TypeScript types for your API | code | `05_typed_api.ts` | `k6 run 05_typed_api.ts`; `npx tsc --noEmit` | Three green checks. Then the instructor uncomments the misspelled `mustBeVegeterian` line: `k6 run` still passes, `npx tsc --noEmit` reports the error. The lesson: k6 removes types, it does not check them. |
| 10.6 | Bundling when you need npm packages | code | `06_bundling.mjs` (+ companion `06_contract.test.ts`) | `npm install`; `k6 run 06_contract.test.ts` (fails); `node 06_bundling.mjs`; `k6 run dist/06_contract.test.js` | The plain run fails on the `zod` import. The build prints `dist/06_contract.test.js  120.9 kB`. The bundled test passes `answer matches the contract` 5 of 5. |
| 10.7 | Lint, format, pre-commit | code | `07_eslint.config.mjs` (+ companions `07_bad_example.ts`, `07_pre-commit.sh`, `.prettierrc.json`) | `npx eslint -c 07_eslint.config.mjs 07_bad_example.ts`; `npx prettier --check .`; `sh ./07_pre-commit.sh` | ESLint reports 5 problems in the bad example: experimental import, hard-coded host, unused variable, console.log, `==`. Prettier reports all files formatted. The hook script exits 0 on the clean files. |
| 10.8 | README and a Makefile so anyone can run it | code | `08_makefile/Makefile` (the README is `/framework/README.md`) | in `08_makefile/`: `make`; `make smoke`; `make profiles`; `make pizza PROFILE=load TIME_SCALE=0.05` | `make` prints the self-writing help. `make profiles` prints `ok` for all six profiles without sending load. `make pizza PROFILE=load TIME_SCALE=0.05` runs the load shape in 27 s. Then the instructor opens `/framework/README.md`. |

Supporting files in `final/` (kept in `start/`, not typed): `package.json`, `tsconfig.json`, `jslib.d.ts`, `.prettierrc.json`, `.prettierignore`.

## The framework itself (`/framework`)

| Path | Run / check | Result on the box |
|---|---|---|
| `tests/smoke.test.ts` | `make smoke`, `make smoke APP=slowshop` | pass, QuickPizza and SlowShop |
| `tests/quickpizza.test.ts` | `make pizza PROFILE=load TIME_SCALE=0.05` | pass, 151 iterations in 27 s |
| `tests/slowshop.test.ts` | `make shop PROFILE=load TIME_SCALE=0.05` | pass, browse 20 VUs + buy 2 VUs |
| all six profiles | `make profiles` (both tests) | `ok` x 6 (validated with `k6 inspect`; only smoke and scaled load were run under load) |
| `bundling/` | `make run-bundle` | pass, zod contract test |
| quality gate | `make check` | tsc, eslint, prettier clean |

## Assignment

`assignments/brief.md`: add a "review my ratings" test to the framework. Solution in `assignments/solution/`
(`k6 run solution/ratings.test.ts`, run on the box, all checks pass).
