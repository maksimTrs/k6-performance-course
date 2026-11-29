# Section 1: Start here

Six theory lessons. No code files. Each lesson lists its teaching points and, where one helps, something real
to show on screen. Facts about k6 versions were checked against k6 v2.4.0 on the build box (`k6 --help`,
`k6 run --help`, `k6 features`) on 2026-11-18; anything not confirmed by a command is marked VERIFY.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 1.1 | What you will build: a tested, observed, automated shop | theory | - | - | the finished picture: scripts, dashboards, a pipeline, a report |
| 1.2 | How to use this course, code download, the companion repo | theory | - | `ls sections/` | the repository layout, a `final/` and `start/` file side by side |
| 1.3 | What k6 is and where it fits (vs JMeter, Gatling, Locust) | theory | - | `k6 version` | one comparison table |
| 1.4 | k6 in 2026: what changed in v1 and v2, and why old tutorials break | theory + demo | - | commands below | old commands failing on v2.4 with their real error text |
| 1.5 | A word of caution: only test what you own | theory | - | `k6 new script.js; cat script.js` | the public URL inside a generated script |
| 1.6 | Course files and cheat sheets | theory (article) | - | - | links |

## 1.1 What you will build: a tested, observed, automated shop

- By the end you can take an application you have never seen and answer: how much traffic does it hold, what
  breaks first, and why. The "why" is the part most courses leave out.
- Two applications, both on your machine: QuickPizza (the official k6 demo, used while you learn the tool) and
  SlowShop (a shop API with nine switchable performance bugs, used to practise finding causes).
- The path: script basics, the six test types, workload modelling, thresholds, realistic data and flows, a
  small test framework, protocols beyond HTTP, browser tests, observability, CI/CD, Kubernetes, AI assistance,
  capstone.
- What "observed" means here: every test run sends metrics, logs, traces and profiles to one Grafana stack and
  is tagged with a test id, so a slow percentile can be followed to a slow query.
- What "automated" means: the same scripts run in GitHub Actions and Jenkins, and a pull request fails when a
  threshold is crossed.
- Who it is for: testers, developers and SREs. You need basic JavaScript and a terminal. No earlier
  performance testing experience.
- What it is not: a tour of a cloud product. Everything runs locally with no paid account.
- Demo: 60 seconds of the end state. One `k6 run` with the web dashboard open, then the same test id in
  Grafana. (Recorded after Sections 9 and 13 exist.)

## 1.2 How to use this course, code download, the companion repo

- Every lesson with code has a file in `sections/NN-name/final/`, named with the lesson number.
- `start/` holds the same file with the comments kept and the code removed. Type along in `start/`, compare with
  `final/` when stuck.
- The comments in the files are the lesson notes: what the next block does, why, and the mistake it avoids.
- `LESSONS.md` in each section lists every lesson with its run command. `RUNLOG.md` holds real output, so you
  can compare your run with a known good one.
- Lessons are short on purpose. Run every command yourself; watching does not build the skill.
- Assignments have a `brief.md` and a solution. Spend 20 minutes before opening the solution.
- Version rule: the course is recorded on k6 v2.4. Run `k6 version`; if yours is older, upgrade first.
- Where to ask: the Q&A, with the command you ran and the full error text.

## 1.3 What k6 is and where it fits (vs JMeter, Gatling, Locust)

- k6 is an open-source load testing tool from Grafana Labs: one program written in Go, tests written in
  JavaScript or TypeScript. License AGPL-3.0.
- "Tests as code": a test is a text file. It is reviewed, versioned and run in CI like any other code. No GUI
  project file.
- It is not Node.js. k6 embeds its own JavaScript engine (Sobek, written in Go); npm packages that need Node
  APIs do not run in it. Demo: `k6 version` prints the Go version, not a Node version.
- One VU is a lightweight goroutine with its own JavaScript runtime, not an OS thread and not a browser, so
  one laptop can run thousands of protocol-level VUs.
- What it tests: HTTP/1.1 and HTTP/2, WebSockets, gRPC, and real browsers through the k6 browser module.
  More protocols through extensions.
- A fair comparison (say it plainly, each tool is good at something):

| | k6 | JMeter | Gatling | Locust |
|---|---|---|---|---|
| Test written in | JavaScript / TypeScript | GUI, saved as XML | Scala, Java, Kotlin, JS | Python |
| Runs on | Go binary | JVM | JVM | Python |
| Strong at | developer workflow, CI, thresholds as pass/fail, Grafana integration | very wide protocol list, many plugins, large installed base | detailed HTML report out of the box | simple Python, easy custom behaviour |
| Weaker at | fewer protocols built in | tests are hard to review in Git | smaller community than JMeter | lower throughput per machine |

- Where k6 fits: teams that want performance tests next to the code, run on every change, with a clear pass or
  fail. Where it fits less: a protocol only JMeter supports, or a team that will not write code.
- VERIFY before recording: Gatling's current language list and each tool's license, on their own sites.

## 1.4 k6 in 2026: what changed in v1 and v2, and why old tutorials break

- Timeline: v1.0 in 2025 was the first stable-API release; v2.0 (May 2026) removed things that had been
  deprecated for years; the course uses v2.4.0.
- Removed in v2, with the replacement:

| Old (in most tutorials) | Now |
|---|---|
| `k6 login` | `k6 cloud login` |
| `k6 cloud script.js` | `k6 cloud run script.js` |
| `--no-summary` | `--summary-mode disabled` |
| executor `externally-controlled` | removed; use scenarios and arrival-rate executors |
| `options.ext.loadimpact` | `options.cloud` |
| the FID browser web vital | INP |

- Deprecated, to be removed in v3: `--out influxdb` and `--out experimental-prometheus-rw`. The recommended
  output is `--out opentelemetry`. The classic "k6 + InfluxDB + Grafana" setup is on its way out; Section 13
  shows the migration.
- New since those tutorials: `--once` and `--scenario` (v2.3), `--http-debug-redact` (v2.4), feature flags
  (`k6 features`), TypeScript with no build step, the built-in web dashboard, automatic extension loading,
  `k6 x mcp` and `k6 x agent` for AI assistants.
- The end-of-test summary also changed layout (THRESHOLDS and TOTAL RESULTS blocks), so screenshots in old
  posts do not match what you see.
- How to check any tutorial: run `k6 run --help` and `k6 --help`; the binary is the source of truth.
- Demo (confirmed on v2.4.0 on the build box):
  - `k6 --help` lists `new, run, cloud, archive, completion, deps, features, inspect, x`. There is no `login`.
  - `k6 run --help | grep -E "once|scenario|redact|summary-mode"` shows the four newer flags.
  - `k6 features` lists `native-histograms`, `native-tracing`, `freeze-env`, `merge-run-tags`,
    `async-metric-context`, all Experimental.
  - `k6 login` prints `unknown command "login" for "k6"`.
  - `k6 run --no-summary script.js` prints `unknown flag: --no-summary`.
- VERIFY before recording (not run by this agent): the release months of v1.0 and v2.0, `k6 cloud login`,
  `options.cloud` as the replacement for `options.ext.loadimpact`, and INP replacing FID, against the release
  notes at https://github.com/grafana/k6/releases.

## 1.5 A word of caution: only test what you own

- A load test and a denial-of-service attack send the same packets. The difference is permission.
- Test only systems you own or have written permission to test. That includes staging environments hosted by
  someone else, third-party APIs your application calls, and CDNs or cloud front doors in the path.
- Many providers have a policy for load tests against their platform. Read it before testing anything hosted.
- The same goes inside a company: a shared test environment has other users. Announce the test, agree a
  window, know who to call.
- Real trap, shown on screen: `k6 new script.js` writes a script that sends 10 VUs for 30 s to
  `https://quickpizza.grafana.com`, a public site. `k6 new --template protocol` defaults to the same address.
  Read a generated script before running it. (Confirmed on v2.4.0; see `sections/03-installing/RUNLOG.md`.)
- In this course every target is `localhost`. The scripts take `BASE_URL` from the environment and default to
  `http://localhost:3333`.
- A load test can also cost money (cloud autoscaling, pay-per-request services, SMS or e-mail triggered by sign
  up). Stub what bills you.
- A checklist to keep: owner's permission, time window, people informed, a way to stop the test, data that can
  be thrown away.

## 1.6 Course files and cheat sheets (article)

- Link to the repository and how to download it as a zip.
- `apps/quickpizza/API_CHEATSHEET.md`: every QuickPizza endpoint the course uses, with real requests and replies.
- `apps/quickpizza/README.md`: how to start, stop and reset the application, and the one-CPU copy for limit tests.
- `sections/05-test-types/final/07_which_test_when.md`: the test type decision table.
- `sections/03-installing/final/09_summary_annotated.md`: the end-of-test summary, line by line.
- `sections/02-concepts/LESSONS.md`: the test plan template and the NFR template.
- Each section's `LESSONS.md` (commands) and `RUNLOG.md` (expected output).
- The k6 documentation for the version used: https://grafana.com/docs/k6/latest/
