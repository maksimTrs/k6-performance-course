# Section 2: run log

Build box: Ubuntu 24.04, 16 vCPU, Docker 29.10.0, k6 v2.4.0. Date: 2026-11-18. Real commands and real output.

k6 runs in this log used `BASE_URL=http://localhost:3344`, a private QuickPizza copy on the box, because the shared
instance on 3333 was being loaded by other work at the time. Lesson 3.8 has the address written in the file and ran
against 3333. Lines are cut at 190 characters.

## Demo scripts

### 2.3 averages lie

```
$ k6 run -q 03_averages_lie.js
requests: 200   (90 % take about 20 ms, 10 % take about 2000 ms)
average   219 ms   <- describes nobody: no request took this long
median     21 ms   <- the typical request
p95      2001 ms   <- 95 % of requests were at least this fast
p99      2002 ms
max      2002 ms   <- the single worst request
The average looks acceptable. One request in ten took 2 seconds, and only
the percentiles show it.
exit code: 0
```

### 2.4 VUs, iterations, RPS (default 5 VUs, 1 s)

```
$ k6 run -q 04_vus_iterations_rps.js
5 VUs, 1 s think time, 2 requests per iteration
  predicted  5 / 1.002 s x 2 = 10.0 requests per second
  measured   10.0 requests per second
  iterations 50 in 10 s
exit code: 0
```

### 2.4 with 10 VUs and 0.25 s think time

```
$ k6 run -q -e VUS=10 -e THINK=0.25 04_vus_iterations_rps.js
10 VUs, 0.25 s think time, 2 requests per iteration
  predicted  10 / 0.253 s x 2 = 79.2 requests per second
  measured   78.9 requests per second
  iterations 400 in 10 s
exit code: 0
```

## Demo for 2.2 and 2.5

The breakpoint runs used by lessons 2.2 and 2.5 (one CPU, then two CPUs) are in
`../05-test-types/RUNLOG.md`, under "5.5 breakpoint" and "breakpoint with two CPUs".

## Commands quoted in Section 1 (run on k6 v2.4.0)

```
$ k6 --help | sed -n '/Core Commands/,/Flags/p'
Core Commands:
  new         Create a test
  run         Run a test
  cloud       Run and manage Grafana Cloud tests

Additional Commands:
  archive     Create an archive
  completion  Generate the autocompletion script for the specified shell
  deps        Resolve and list the dependencies of a test
  features    List available feature flags
  inspect     Inspect a script or archive
  x           Extension subcommands
$ k6 login
level=error msg="unknown command \"login\" for \"k6\""
$ k6 run --no-summary script.js
level=error msg="unknown flag: --no-summary"
$ k6 features
FEATURE                LIFECYCLE      DESCRIPTION
async-metric-context   Experimental   Propagate metric context through asynchronous operations
freeze-env             Experimental   Freeze __ENV object to prevent modifications from JS code
merge-run-tags         Experimental   Merge run tags across config layers instead of replacing
native-histograms      Experimental   Use native histograms for trend metrics
native-tracing         Experimental   Trace the test run, scenarios, VUs and iterations as spans
```
