# Section 29: Building a production-grade k6 framework

`final/` is the finished framework, a project of its own (package.json, tsconfig, config, data, src, tools, tests,
.github/workflows, ci/Jenkinsfile). `start/` is generated (`python tools/make_starter.py sections/29-production-framework`):
every file a lesson types keeps only its comments. Before a recording, `bash stage.sh <files typed in this lesson>`
fills `start/` with the finished version of every other file and runs `npm ci` once.

Once per machine: Node 20+, k6 2.4.0, `cd final && npm ci`. SlowShop on :8081, QuickPizza on :3333. The runner fills in
the PUBLIC demo passwords of the two training apps for `TARGET_ENV=local` only; anywhere else they come from the
environment (`SLOWSHOP_PASSWORD`, `QUICKPIZZA_USER`, `QUICKPIZZA_PASSWORD`).

| Ref | Title | Typed on camera | Run on camera | What the viewer sees |
|---|---|---|---|---|
| 29.1 | The assignment | nothing | `npm run smoke`, `ls results/<run>` | Weak spots in earlier scripts (`sections/15-server-observability/final/lib/shop.js`, `sections/16-bottleneck-lab/final/lib/lab.js`): own login each, password in the file, fallback host, `% tokens.length` reuse. Then the finished framework: GATE PASSED and a folder per run. |
| 29.2 | The blueprint | `src/framework/config/types.ts` | `npm run typecheck`; `grep -rn "suites/" src/framework` (no output) | The two layers in the folder tree, the types, tsc clean, and proof that the toolkit never imports a suite. |
| 29.3 | Settings that cannot go wrong | `src/framework/config/validation.ts` (buildConfig) | `node tools/run.mjs lod`; `TARGET_URL=http://10.0.0.5:8081 npm run smoke`; `RATE=500 npm run smoke`; `TARGET_ENV=staging npm run smoke`; `npm run smoke` | Each wrong setting stops before any request with its own message; the healthy smoke passes. |
| 29.4 | One phone line and a login badge | `src/framework/http/HttpTransport.ts`, `AuthenticatedClient.ts`, `src/framework/auth/LoginTokenProvider.ts` | `node --import tsx --test tests/auth.test.ts`; `npm run smoke` | Three login tests pass with a fake phone line; the smoke run logs in once (`auth_attempts 1`). |
| 29.5 | Services and flows | `src/suites/slowshop/services/OrderService.ts`, `flows/CheckoutFlow.ts`, `composition.ts` | `node --import tsx --test tests/slowshop.test.ts`; `npm run smoke` | Four contract tests pass; every endpoint called 4 times, GATE PASSED. |
| 29.6 | Test data that does not collide | `src/framework/data/allocation.ts`, `SharedDataset.ts` | `node --import tsx --test tests/data.test.ts`; `node tools/generate-data.mjs 3`; `RATE=80 npm run load`; `node tools/generate-data.mjs 300` | With 3 accounts the load run stops checkouts with `data_exhausted`, GATE FAILED, exit 99. |
| 29.7 | Workload from a traffic mix | `src/framework/config/workloads.ts` | `npm run profiles`; `k6 inspect` of the load scenarios; `npm run load` | 7 browse + 3 checkout per second, warm-up apart; about 23 api requests per second (695 in 30 s). |
| 29.8 | Measuring what users feel | `src/framework/k6/trace.ts`, `runJourney.ts` | fault `thread_starve` on; `OTEL=true RATE=30 npm run load`; bookmarks in `results/<run>/k6.log` | Grafana "k6 test run" for the run, journey p95 per journey in Explore, one bookmarked trace in Tempo (k6's trace id, SlowShop's spans). |
| 29.9 | Gates you can trust | `src/framework/config/thresholds.ts` | `RATE=30 npm run load` healthy, then with `thread_starve`; `echo $?` | Healthy GATE PASSED; faulty GATE FAILED, exit 99, the failed gates named. |
| 29.10 | Run records and reports | `tools/evaluate.mjs` | `npm run load`; `ls`, `cat gate.json`, `manifest.json`, `junit.xml`; `report.html` in Chrome; `node --import tsx --test tests/reporting.test.ts` | Every file of a run explained; the HTML report's pages. |
| 29.11 | Running the framework in CI | nothing (workflows and Jenkinsfile read) | `act ... performance.yml`; `act ... load-gate.yml --network host` green and red; Jenkins job `perf-framework` green and red | act job succeeded / failed with exit 99; Jenkins stage view, console, JUnit test report, k6 HTML report, archived run folders. |
| 29.12 | A second application: QuickPizza | `src/suites/quickpizza/definition.ts`, `services/PizzaService.ts`, `composition.ts` | `SUITE=quickpizza npm run smoke`; `SUITE=quickpizza npm run load`; `npm run profiles` | Same runner, same gate, no toolkit change. |

## The pieces and why each exists

| Piece | File | Why |
|---|---|---|
| Blueprint types | `src/framework/config/types.ts` | every file agrees on the shapes; the toolkit knows no app |
| Start-up checklist | `config/validation.ts`, `config/load.ts` | wrong settings stop before load; approved hosts; budgets; production smoke only; secrets from env |
| Phone line | `http/HttpTransport.ts`, `k6/K6HttpTransport.ts` | one place sets timeout, tags, trace headers; a fake can replace it in tests |
| Badge clip + login | `http/AuthenticatedClient.ts`, `auth/LoginTokenProvider.ts` | token per VU, cached, dropped on 401, never a hidden retry |
| Services, flows, assembly | `suites/<app>/services`, `flows`, `composition.ts` | app knowledge in one place; content checks, not only status |
| Data | `data/allocation.ts`, `data/SharedDataset.ts` | shared vs exclusive vs generated; exhaustion is loud |
| Workload | `config/workloads.ts` | traffic mix to arrival-rate scenarios, warm-up apart, five profiles |
| Journey measurement + traces | `k6/runJourney.ts`, `k6/trace.ts`, `k6/metrics.ts` | what users feel; one outcome per journey; trace ids into the server; bounded bookmarks |
| Gate | `config/thresholds.ts`, `config/slo/<app>.json` | promises plus evidence; exit 99 |
| Run records | `tools/run.mjs`, `tools/evaluate.mjs`, `tools/junit.mjs`, `reporting/summary.ts` | a folder per run: summary, manifest, gate, junit, HTML report, log |
| Proof of the framework | `tests/*.test.ts`, `tools/profiles.mjs`, `tools/verify.mjs`, `.github/workflows`, `ci/Jenkinsfile` | unit tests with fakes; every profile built; CI on every commit; the gate in pipelines |

Differences from the owner's sample (`reference/reusable-framework/perf-framework`): k6 2.4.0 (sample 1.8.2),
`@types/k6` 2.3.1; end-user login (email/password, per VU) instead of OAuth client credentials; `TARGET_URL` instead of
`BASE_URL` (the recorder's shell sets BASE_URL for QuickPizza); trace flag 01 (sampled) so SlowShop records the trace;
the console log, an HTML report and JUnit XML are kept in each run folder; CI builds every profile instead of a mock
server run, and a separate gate workflow and Jenkins job run against SlowShop.
