# Resume lines from this course

Rules before you copy anything:

1. Only claim what you did. Every line below maps to a section of this course; if you skipped the
   section, skip the line.
2. Replace every `<N>` with a number from YOUR runs (the summary, the dashboard, the report).
   Do not copy numbers from the lectures and do not round up.
3. A course project is a project. Put it under "Projects" and say what the system was (a Spring
   Boot shop API with planted faults). At work, redo the same thing on a real service and move
   the line to "Experience".
4. One line = action + tool + result you can show. If you cannot show it, cut it.

## Lines by skill

**Scripting and workload modelling** (script basics to test data)
- Wrote k6 (v2) load tests in JavaScript/TypeScript for a REST shop API covering `<N>` user
  journeys (browse, search, cart, checkout) with token correlation and CSV-driven data for `<N>`
  unique users.
- Built an open-model workload from a traffic profile (`<N>` requests/s peak, `<N>` % checkout)
  using arrival-rate scenarios, and tracked dropped iterations to prove the target rate was met.
- Ran smoke, load, stress, spike, soak and breakpoint tests; found the breaking point at `<N>`
  requests/s on a `<N>`-vCPU instance and documented how the service failed and recovered.

**Thresholds and reporting** (metrics and thresholds, outputs and reports)
- Turned service level targets (p95 under `<N>` ms, errors under `<N>` %) into k6 thresholds per
  endpoint and per scenario, so each run passes or fails without manual review.
- Produced run reports (HTML dashboard export plus a one-page summary) comparing each run with a
  stored baseline.

**Framework** (a k6 framework)
- Designed a reusable k6 test framework in TypeScript (environment config, load profiles, API
  clients, flows) so a new test type needs `<N>` lines and no copy-paste.

**Observability and bottleneck analysis** (Grafana metrics, server side, bottleneck lab, capacity)
- Sent k6 metrics over OpenTelemetry to Prometheus and built Grafana dashboards that place load,
  latency percentiles and server metrics on one timeline.
- Instrumented a Java service with the OpenTelemetry agent and Pyroscope (no code changes) and
  linked k6 requests to traces with W3C trace context.
- Diagnosed `<N>` performance faults from test evidence (N+1 queries, a missing index, connection
  pool exhaustion, a slow downstream call, lock contention) and verified each fix with a rerun:
  p95 on the affected endpoint went from `<N>` ms to `<N>` ms at the same load.
- Estimated capacity per instance and the scaling behaviour from stepped load tests.

**Browser performance** (k6 browser)
- Measured Core Web Vitals (LCP, CLS, INP) under back-end load with k6 browser in a hybrid test
  (`<N>` protocol users plus `<N>` browsers) and set page-level budgets as thresholds.

**CI/CD and scale** (pipelines, GitHub Actions, Jenkins, Grafana Cloud, distributed runs)
- Added a performance gate to GitHub Actions and Jenkins: a smoke test on every pull request and
  a scheduled load test, with thresholds deciding the build result and reports kept as artifacts.
- Ran distributed tests on Kubernetes with the k6-operator (`<N>` runner pods) and combined load
  with fault injection to check behaviour during a dependency failure.

**AI-assisted testing** (AI to write tests, AI to analyse results)
- Set up the k6 MCP server with an AI coding assistant and project rules so generated scripts
  follow the team framework; reviewed generated scripts against a written checklist before use.
- Built a results-analysis script where every AI finding must cite a metric value present in the
  run data; findings that fail validation are rejected automatically.

## How to talk about it

Use the same four steps for any line above. It takes about 40 seconds.

1. **Context**: "A shop API on Spring Boot and Postgres. Target was p95 under `<N>` ms at `<N>`
   orders per second."
2. **What I did**: "I modelled the traffic as three scenarios with arrival-rate executors and ran
   a stepped load test."
3. **What I found, with evidence**: "At `<N>` requests per second p95 on the product list tripled.
   CPU was low. The trace showed one database span per product: an N+1 query."
4. **Result**: "After the fix I reran the same test. p95 went from `<N>` to `<N>` ms. I added a
   threshold so it cannot come back unnoticed."

Things interviewers check: you can explain open versus closed models, you can say why you chose
each number in the workload, and you say "I don't know, here is how I would find out" instead of
guessing.

What not to write: "expert in k6" after one course; a tool list with no results ("k6, Grafana,
Jenkins, Kubernetes"); numbers you cannot reproduce; "tested with 1 million users" when it was
1 million requests.

## LinkedIn "About" sample

Replace the parts in angle brackets. Keep it this short.

> QA engineer moving into performance engineering. I write load tests as code with Grafana k6
> and I care about the part after the test: finding out why it was slow. Recent project: a full
> performance test of a Spring Boot shop API, from workload model to CI gate, where I traced
> `<N>` bottlenecks (N+1 queries, pool exhaustion, a missing index) using Prometheus, Tempo and
> Pyroscope and proved each fix with a rerun. I also use AI assistants to draft scripts and
> summarise results, with one rule: every claim has to point at a number in the data.
> Tools: k6, JavaScript/TypeScript, Grafana, Prometheus, OpenTelemetry, GitHub Actions, Jenkins,
> Kubernetes (k6-operator). Code: `<link to your repository>`.

## Your proof folder

Keep these from the capstone; they are what you show when someone asks "can I see it?".

- The workload model page.
- One test script and the framework folder, in a public repository (no secrets, local targets only).
- A dashboard screenshot with load and server metrics on one timeline.
- One before/after comparison of a bottleneck fix.
- A pipeline run that failed on a threshold, and the fixed run.
