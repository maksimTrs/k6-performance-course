# Migrating from JMeter to k6

This lesson has three files:

- this mapping table,
- `04_sample_plan.jmx`: a small hand-written JMeter plan, run with JMeter 5.6.3 in non-GUI mode
  (`jmeter -n -t 04_sample_plan.jmx -l results.jtl`),
- `04_jmeter_equivalent.js`: the same plan as a k6 script, which we run against QuickPizza.

Run: `k6 run 04_jmeter_equivalent.js` (10 VUs, 25 seconds).

## The idea in one paragraph

A JMeter test is a tree of elements saved as XML; behaviour comes from where an element sits in
the tree (scope). A k6 test is a JavaScript program; behaviour comes from the order of the lines.
So you do not convert a `.jmx` file, you re-express the test: what load, which requests, which
data, which pass criteria.

## Mapping table

| JMeter | k6 | Notes |
|---|---|---|
| Test Plan (`.jmx`) | A script file (`.js` / `.ts`) | Plain text, so code review and diffs in git work. |
| Thread Group: threads | `vus` in a VU executor | Threads are OS threads; VUs are lightweight, so one machine holds many more. |
| Thread Group: ramp-up | `ramping-vus` with `stages` | Ramp-up of 10 s to 10 threads = stage `{ duration: '10s', target: 10 }`. |
| Thread Group: loop count | `per-vu-iterations` (`iterations`) | "Loop forever + duration" = a stage or `duration`. |
| Thread Group: duration / scheduler | `duration` or the sum of `stages` | |
| Several Thread Groups | Several `scenarios` | Each with its own executor, `exec` function and `startTime`. |
| setUp / tearDown Thread Group | `setup()` / `teardown()` | Run once; `setup()` data is passed to every VU. |
| Ultimate / Concurrency Thread Group (plugins) | `ramping-vus` stages | Built in, no plugin. |
| Arrivals Thread Group, Throughput Shaping Timer (plugins) | `constant-arrival-rate`, `ramping-arrival-rate` | The open model is built in. |
| HTTP Request sampler | `http.get`, `http.post`, `http.request` | |
| HTTP Request Defaults | A `BASE_URL` constant and a small client module | |
| HTTP Header Manager | `headers` in request params | An object you can spread and override. |
| HTTP Cookie Manager | Automatic per-VU cookie jar; `http.cookieJar()` | Cookies are kept per VU without configuration. |
| HTTP Cache Manager | No equivalent at protocol level | Use k6 browser if caching behaviour matters. |
| HTTP Authorization Manager | Headers, or the `auth` param for basic/NTLM | |
| User Defined Variables | `const` values | |
| Properties: `-Jname=value`, `${__P(name)}` | `-e NAME=value`, `__ENV.NAME` | |
| CSV Data Set Config | `SharedArray` + `open()` + papaparse, or `k6/experimental/csv` | The csv module is still experimental in v2.4; papaparse is the stable path. |
| CSV sharing mode / recycle | Your index: `__VU`, `exec.scenario.iterationInTest`, `%` | You decide who gets which row. |
| Regular Expression Extractor | `res.body.match(/.../)` or `findBetween` (k6-utils) | |
| JSON Extractor / JMESPath | `res.json('path.to.value')` | The value is a normal variable. |
| CSS / XPath Extractor | `res.html().find('selector')` | CSS selectors; there is no XPath. |
| `${variable}` substitution | Template literals: `` `${variable}` `` | |
| Response Assertion | `check()` | A failed check does not stop the VU or fail the run. |
| Duration Assertion | `threshold` on `http_req_duration` | Evaluated on percentiles over the run, not per sample. |
| "Fail the build" (plugins, scripts on the JTL) | `thresholds`; exit code 99 | Built in. |
| Constant Timer | `sleep(1)` | Runs where you write it, not "before each sampler in scope". |
| Uniform / Gaussian Random Timer | `sleep(min + Math.random() * range)`; `randomIntBetween` | Write a normal-distribution helper if you need a true Gaussian. |
| Constant Throughput Timer | `constant-arrival-rate` executor | The executor sets the rate; no timer maths. |
| Transaction Controller | `group('name', fn)` | For a timing of the whole group, add a custom `Trend`. |
| Loop / While / If Controller | `for`, `while`, `if` | |
| Throughput Controller (percent) | Weighted choice in code, or one scenario per journey | |
| Random / Interleave Controller | `randomItem([...])`, index with `__ITER` | |
| Once Only Controller | `if (__ITER === 0)` or `setup()` | |
| Module / Include Controller, Test Fragment | `import` from a module | |
| Pre/Post Processors (JSR223, BeanShell) | Lines of JavaScript before/after the request | Groovy and Java libraries are not available; rewrite the logic in JS. |
| Functions `${__Random()}`, `${__UUID()}`, `${__time()}` | `randomIntBetween`, `uuidv4`, `Date.now()` | |
| View Results Tree | `console.log`, `--http-debug`, `--http-debug=full` | For debugging with one VU only. |
| Summary / Aggregate Report | End-of-test summary; `handleSummary()` | |
| HTML dashboard report (`-e -o`) | Web dashboard: `K6_WEB_DASHBOARD=true`, with HTML export | |
| Backend Listener (InfluxDB) | `--out opentelemetry` | Recommended metrics output in k6 v2. |
| JTL results file | `--out json=file` or `--out csv=file` | |
| Non-GUI run: `jmeter -n -t plan.jmx` | `k6 run script.js` | There is no GUI mode to avoid. |
| Distributed testing (controller + remote servers, RMI) | k6-operator on Kubernetes, or Grafana Cloud k6 | No RMI ports to open. |
| Plugins Manager | Extensions (`k6 x explore`), resolved automatically at run time | |
| HTTP(S) Test Script Recorder | k6 Studio, or HAR conversion | |
| JDBC, JMS, FTP, LDAP samplers | Extensions (for example xk6-sql) where one exists | Check `k6 x explore` first; not everything has an equivalent. |
| WebSocket (plugin), gRPC (plugin) | `k6/websockets`, `k6/net/grpc` | Built in. |

## What does not map one to one

- **Scope.** In JMeter a timer, assertion or header manager applies to every sampler in its
  scope. In k6 nothing is implicit. When translating, list what each scoped element applied to,
  then write it explicitly (or put it in a shared function).
- **Threads and memory.** JMeter threads are heavy and the JVM heap needs tuning. k6 VUs are
  light, but each VU has its own JavaScript runtime, so big data must go in a `SharedArray`.
- **Open model.** Plain JMeter Thread Groups are a closed model. If the JMeter test used a
  Constant Throughput Timer to hold a rate, translate the intent (a rate) to an arrival-rate
  executor, not the mechanism.
- **Embedded resources.** "Retrieve all embedded resources" has no switch in k6. Request the
  important ones with `http.batch`, or measure the page with k6 browser.
- **Languages.** Groovy/Java code and JAR libraries do not carry over. k6 is JavaScript on a Go
  runtime, not Node.js and not a JVM.
- **No GUI.** There is no tree to click through. In return, tests are reviewed like code.
- **Results.** JMeter stores every sample (JTL). k6 aggregates by default; ask for raw samples
  with `--out json` or `--out csv` only when you need them.

## Migration procedure

1. **Inventory.** For each `.jmx`: thread groups, rates, data files, extractors, assertions,
   plugins, Groovy scripts. Mark what is still used.
2. **Write the workload model first.** Users or rate, ramp, duration, journey mix. Decide open
   or closed per journey. Do not copy thread counts blindly.
3. **Translate one journey by hand** using the table. Start with the busiest one.
4. **Prove equivalence at low load.** Run JMeter and k6 with one user against the same
   environment and compare the request list (method, URL, body, headers) at a proxy or in the
   server access log.
5. **Compare under load.** Same rate, same duration, same environment, both tools. Expect small
   differences (connection reuse, timers); explain any large one before trusting either number.
6. **Move the gates.** Turn assertions and manual pass criteria into thresholds.
7. **Move reporting and CI.** Output to your metrics backend, then swap the pipeline step.
8. **Retire the `.jmx`** only after one release cycle of running both.

## About the `jmeter-to-k6` converter

Grafana published a converter (`jmeter-to-k6` on npm). Status checked on 2026-11-18: the GitHub
repository is archived and has moved to `grafana-cold-storage/jmeter-to-k6`; its last push was in
February 2022; the latest npm release (1.0.0) is from May 2020. It predates scenarios as they are
used today and it is not maintained. Do not build a migration on it. It was not run for this
course. If you have hundreds of plans, an AI assistant with the mapping table above, the k6 MCP
server and a human review (the AI sections of this course) is the practical route; a converter's output would need
the same review anyway.
