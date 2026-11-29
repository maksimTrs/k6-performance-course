# Forty interview questions with model answers

How to use this file: cover the answer, say yours out loud, then compare. A model answer is the
shape of a good answer, not a text to memorise. Wherever an answer says "in my runs", replace it
with a number or a screenshot from your own course work. Facts are for k6 v2.4.

## A. Performance testing concepts (1-6)

**1. What is the difference between load, stress, spike, soak and breakpoint tests?**
A load test runs the traffic you expect and checks the system meets its targets. A stress test
goes above that level to see how the system behaves when it is overloaded and whether it recovers.
A spike test applies a sudden jump with almost no ramp. A soak test holds normal load for hours to
find slow problems such as memory leaks and connection leaks. A breakpoint test keeps increasing
load until the system fails, to find the limit. I also run a smoke test first: one or two users for
a minute, to prove the script and the environment work before spending time on a real run.

**2. Why do we report percentiles and not the average response time?**
An average hides the slow requests. If 95 requests take 100 ms and 5 take 5 seconds, the average is
about 345 ms, which describes none of the users. The p95 tells me 95 % of requests were at or below
that value, and the p99 shows the tail that real users complain about. I report p50, p95 and p99
together with the request rate and the error rate, because a fast response time is meaningless if
half the requests failed.

**3. What is the difference between response time, throughput and concurrency?**
Response time is how long one request takes. Throughput is how many requests the system completes
per second. Concurrency is how many requests or users are in progress at the same moment. They are
linked: in a closed system, throughput is roughly concurrency divided by (response time plus think
time). That is why 100 virtual users does not mean 100 requests per second, and why I always state
the load as a rate or as users with a stated think time.

**4. Explain open and closed workload models.**
In a closed model a fixed number of users each wait for a response before sending the next request,
so when the server slows down, the load generator slows down with it. In an open model new
requests arrive at a set rate no matter how the server is doing, which is how public traffic
behaves. In k6 the VU executors (constant-vus, ramping-vus) are closed and the arrival-rate
executors (constant-arrival-rate, ramping-arrival-rate) are open. I use an open model when the
requirement is stated as requests per second, and a closed model for a fixed pool of users, such as
an internal tool with 200 staff.

**5. What is coordinated omission?**
It is a measurement error in closed-model tests. When the server stalls, each virtual user is stuck
waiting, so the tool sends fewer requests during the bad period and records only a few slow
samples. The requests that should have been sent, and would have been slow, are missing from the
data, so the percentiles look better than what users experienced. The fix is an open model: an
arrival-rate executor keeps starting iterations on schedule, and k6 reports `dropped_iterations`
when it cannot. I treat any dropped iterations as a finding to explain.

**6. How do you decide what "good performance" means for a test?**
I do not invent targets. I start from a service level objective if one exists, for example "95 %
of checkout requests under 500 ms and under 0.1 % errors at 50 orders per second". If there is no
SLO, I take production data: current peak rate, current percentiles, and the business forecast.
Then I write those as k6 thresholds so the test passes or fails by itself. A run with no pass or
fail criteria is a demo, not a test.

## B. k6 scripting (7-13)

**7. Describe the k6 test lifecycle.**
There are four stages. Init code is everything outside functions; it runs once per VU and is where
I import modules, read files and define options. `setup()` runs once before the load and its
return value is passed to every VU, which is where I create test data or fetch a token. The default
function (or the function named by a scenario's `exec`) is VU code and runs once per iteration.
`teardown()` runs once at the end. HTTP requests are not allowed in init code, and `open()` works
only in init code.

**8. Each VU is described as its own JavaScript runtime. What does that mean in practice?**
A global variable is not shared between VUs. If I count requests in a plain variable, every VU has
its own counter. To aggregate across VUs I use a custom metric (Counter, Trend, Rate, Gauge). To
share read-only data without copying it into every VU I use `SharedArray`. Data returned from
`setup()` is also copied to each VU, so I keep it small.

**9. How do you correlate dynamic values, such as a token or an order id?**
I read the value from the response and keep it in a variable: `res.json('token')` for JSON, a
header from `res.headers`, or `findBetween` from the k6-utils library for text and HTML. Then I use
it in the next request. Before using it I check it exists, because under load the previous request
may have failed and the next line would otherwise throw. Hard-coded ids from a recording are the
most common reason a script works once and then fails.

**10. What is the difference between a check and a threshold?**
A check is an assertion on one response, such as status 200 or a field being present. A failed
check is counted but does not stop the test or change the exit code. A threshold is a rule on a
metric for the whole run, such as `http_req_duration: ['p(95)<500']` or `checks: ['rate>0.99']`.
When a threshold fails k6 exits with code 99, which is what fails a pipeline. So checks collect
evidence and thresholds make the decision.

**11. How do you handle test data for many users?**
I load it in init code into a `SharedArray`, parsed with papaparse or with the
`k6/experimental/csv` module for large files. Then I choose a row with numbers k6 guarantees:
`exec.scenario.iterationInTest` gives a value unique across the whole test, and `__VU` gives a
fixed row per user. I decide on purpose whether data may repeat: reading a product can repeat,
registering a user cannot. For one-time data I make sure the file has more rows than the test has
iterations.

**12. How do you keep secrets out of scripts?**
Nothing sensitive is written in the script or committed. I pass values with environment variables
(`-e NAME=value`, read through `__ENV`) or with k6 secret sources (`--secret-source`), and in a
pipeline they come from the CI secret store. I also check that tokens are not printed by
`console.log` or sent as metric tags, because tags end up in dashboards. A `.env.example` file
documents the names without the values.

**13. How do you organise a k6 project that more than one person works on?**
I separate what changes at different speeds. Environments and load profiles are configuration.
API calls live in small client modules. User journeys are flows that call the clients. Tests are
thin files that choose a flow, a profile and thresholds. In this course that is the `framework/`
folder, written in TypeScript, which k6 runs directly. The result is that a new endpoint is added
in one place and a new test type is a few lines.

## C. Workload modelling and executors (14-18)

**14. Which executors does k6 have and when do you use each?**
`shared-iterations` and `per-vu-iterations` run a fixed amount of work, good for data setup and
quick checks. `constant-vus` and `ramping-vus` hold or ramp a number of users, a closed model.
`constant-arrival-rate` and `ramping-arrival-rate` start iterations at a fixed or changing rate,
an open model. I choose by the requirement: "500 logged-in users" is a VU executor, "200 orders
per second" is an arrival-rate executor.

**15. With an arrival-rate executor, what are preAllocatedVUs and maxVUs, and what are dropped iterations?**
The executor needs a free VU every time it starts an iteration. `preAllocatedVUs` are created
before the test starts; `maxVUs` lets k6 add more during the run. If no VU is free when an
iteration is due, k6 skips it and counts it in `dropped_iterations`. That means the system or the
load generator could not keep up with the target rate. I size the pool as rate multiplied by the
expected iteration duration, plus headroom, and I add a threshold on `dropped_iterations`.

**16. How do you turn business numbers into a workload model?**
I start from production: requests per endpoint in the peak hour, from access logs or the APM tool.
I convert that to a rate per second for each journey and keep the mix, for example 70 % browse,
20 % search, 10 % checkout. Each journey becomes a scenario with its own executor and rate. I add
think time from real session data if I have it. Then I write the model down, because a test result
only means something next to the model that produced it.

**17. Why does think time matter?**
Without think time each VU sends requests as fast as the server answers, so a few VUs produce the
traffic of many real users and things like sessions and connection counts are unrealistic. With
think time, concurrency and request rate are in a realistic ratio. I randomise it in a range so the
users do not move in step. In an open-model scenario the rate is set by the executor, so think
time there changes how many VUs are needed, not the rate.

**18. How do you run several user journeys in one test?**
With scenarios. Each scenario has its own executor, its own `exec` function, start time and tags.
k6 tags every metric with the scenario name, so I can set thresholds per scenario, such as
`http_req_duration{scenario:checkout}`. I can also start a scenario later with `startTime`, for
example a spike in the middle of steady background load.

## D. Metrics and thresholds (19-23)

**19. Which built-in metrics do you look at first after a run?**
`http_req_failed` and `checks` first, because timing numbers from failed requests mean nothing.
Then `http_reqs` to confirm the test produced the load I planned, and `dropped_iterations` for
open models. Then `http_req_duration` percentiles, split by endpoint with the `name` tag. If
duration is high I look at `http_req_waiting` against `http_req_blocked` and
`http_req_connecting` to see whether the time is in the server or in connection setup.

**20. How do you set a threshold for one endpoint or one scenario?**
With a tag filter in the threshold name: `'http_req_duration{name:checkout}': ['p(95)<500']` or
`{scenario:browse}`. I set the `name` tag on requests whose URL contains an id, so that
`/products/1` and `/products/2` are one series and not thousands. For a business measure I create
a custom Trend or Rate and put a threshold on that.

**21. What does abortOnFail do, and when do you use it?**
A threshold can be written as an object with `abortOnFail: true` and a `delayAbortEval`. If it
fails, k6 stops the test early. I use it in pipelines and in breakpoint tests: when the error rate
passes 5 %, there is no reason to keep loading a broken system for 20 more minutes. The delay
stops the test aborting on the first few samples, when percentiles are unstable.

**22. Which metric types can you create, and give an example of each.**
Counter adds up values, for example orders placed. Gauge keeps the last value, for example queue
length read from a response. Rate is the share of true values, for example successful checkouts.
Trend collects values and gives percentiles, for example the time for a whole login flow measured
with `Date.now()`. All four accept tags and thresholds.

**23. How do you send k6 results to Grafana today?**
The recommended output is OpenTelemetry: `k6 run --out opentelemetry` sends metrics by OTLP to a
collector or to Grafana Alloy, and from there to Prometheus or Grafana Cloud. I tag each run with a
`testid` so one dashboard can show one run or compare two. For a quick local look there is the
built-in web dashboard (`K6_WEB_DASHBOARD=true`), which can also export an HTML report. The older
InfluxDB output and the experimental Prometheus remote-write output are legacy; I would migrate
them.

## E. Observability and bottleneck hunting (24-28)

**24. The p95 doubled in a load test. How do you find out why?**
I work from the outside in and I do not guess. First k6: which endpoint and from which point in
the ramp, and is the time in waiting or in connecting. Then server metrics for the same time
window: CPU, memory, garbage collection, thread and connection pools, database connections. Then
traces for slow requests, to see which span holds the time, and logs for errors and timeouts. Each
step either confirms or rejects a hypothesis, and I write down the evidence: a metric, a log line
or a trace id.

**25. What are the USE and RED methods?**
USE is for resources: for each one (CPU, memory, disk, network, pools) look at utilisation,
saturation and errors. RED is for services: rate, errors and duration of requests. I use RED to
see which service is slow and USE to see which resource inside it is the limit. Saturation is the
one people miss: a pool at 100 % with requests queueing explains a latency rise long before CPU
looks busy.

**26. How do you link a k6 request to a server-side trace?**
The request needs a W3C `traceparent` header. k6 can add it with the
`http-instrumentation-tempo` jslib (`instrumentHTTP`), and the application, instrumented with OpenTelemetry, continues the same trace. In
Grafana I can then go from a slow period in the k6 dashboard to traces in Tempo for that window,
filtered by service, and open the slowest one. I also put the `testid` on the k6 metrics so the
load test and the server data are easy to line up by time.

**27. Name three server-side bottlenecks you have found and how each one looked.**
From the SlowShop lab in this course. An N+1 query: response time grew with page size and the
trace showed one database span per row. A connection pool that was too small: CPU was low, the
pool's pending-connections metric was above zero, and latency rose in steps as load increased. A
missing index: one endpoint was slow at any load, the database showed sequential scans, and the
profile pointed at the query. In each case I confirmed the fix by rerunning the same test and
comparing the two runs.

**28. How do you know the load generator is not the bottleneck?**
I watch the generator while the test runs: CPU below roughly 80 %, memory stable, no network
limit. In k6 I check `dropped_iterations` and whether `http_req_blocked` or `http_req_sending`
grow, which point at the client side. If the target rate is not reached and the server is idle,
the generator or the network is the limit. Then I reduce work in the script (less logging, discard
response bodies I do not read) or distribute the test.

## F. CI/CD and distributed runs (29-33)

**29. How does a k6 test fail a pipeline?**
Through the exit code. When a threshold fails, k6 exits with 99 and the pipeline step fails. So
the gate is defined in the script, in version control, next to the test. Checks alone never fail
a build; I add a threshold on the `checks` rate. One trap: a script that throws on every iteration
still exits 0, so I also set thresholds that need real traffic, such as a minimum on `http_reqs`.

**30. Which performance tests belong in a pipeline, and where?**
A smoke test on every pull request: a minute or two, a few VUs, loose thresholds, to catch broken
endpoints and large regressions. A short load test on merge to main or nightly against a stable
environment, with real thresholds. Stress, soak and breakpoint tests are scheduled or run by hand,
because they take long and need a quiet environment. I keep PR tests short, or people start to
skip them.

**31. How do you run k6 in GitHub Actions and in Jenkins?**
In GitHub Actions I use the Grafana actions to install and run k6 (`grafana/setup-k6-action` and
`grafana/run-k6-action`), pass secrets as environment variables, upload the summary and HTML
report as artifacts, and comment the result on the pull request. In Jenkins I use a declarative
Jenkinsfile with a stage that runs k6 from the binary or the `grafana/k6` Docker image, archives
the report, and lets the exit code mark the build. In both, the thresholds decide, not a person
reading a graph.

**32. One machine is not enough. What are your options?**
First I check the script is efficient, because a single k6 instance can produce a lot of load.
After that: Grafana Cloud k6, which runs the same script from managed load zones, or the
k6-operator on Kubernetes, where a `TestRun` resource splits the test over a number of pods with
execution segments. With the operator I send metrics from all pods to one backend, because each
pod has only its own share of the data and thresholds are evaluated per pod.

**33. How do you compare today's run with last week's?**
I store a machine-readable summary for every run with its metadata: commit, environment, test
type, `testid`. A comparison then uses plain arithmetic: percentage change in p95, error rate and
throughput per endpoint, with a tolerance, because two runs of the same build differ a little. I
only call something a regression when it is outside the normal run-to-run variation, which I know
from repeating the baseline several times.

## G. k6 browser (34-36)

**34. When do you use the k6 browser module instead of protocol-level requests?**
Protocol tests measure the back end and are cheap, so they produce the load. Browser tests drive a
real Chromium and measure what the user sees: rendering, JavaScript, Web Vitals. A browser VU
costs far more CPU and memory than a protocol VU. So I run a hybrid test: hundreds of protocol VUs
create the load and a few browser VUs measure the front end during that load.

**35. Which Web Vitals does k6 report and what are the "good" limits?**
k6 browser reports LCP (Largest Contentful Paint, good is up to 2.5 s), CLS (Cumulative Layout
Shift, good is up to 0.1, no unit), INP (Interaction to Next Paint, good is up to 200 ms), plus
FCP and TTFB. FID is gone; INP replaced it. The metrics are named `browser_web_vital_lcp` and so
on, and I set thresholds on them per page using the URL tag. INP only has a value if the script
interacts with the page.

**36. What changes when you convert a Playwright test to k6 browser?**
The API is deliberately close to Playwright, so locators and actions mostly carry over, but it is
not the full Playwright API. The test becomes a default async function inside a scenario with
`options.browser.type: 'chromium'`. Page comes from `browser.newPage()` and must be closed.
Assertions become checks or the `expect` from the k6-testing library. And I add what a performance
test needs: thresholds on Web Vitals and think time.

## H. AI-assisted performance testing (37-38)

**37. What does k6 give an AI coding assistant, and what did you verify about it?**
k6 v2.4 has `k6 x mcp`, an MCP server, and `k6 x agent init`, which writes the configuration for
assistants such as Claude Code and Cursor. In the course we listed what the server really offers:
tools `info`, `validate_script`, `run_script`, `list_sections`, `get_documentation` and
`search_terraform`; prompts `generate_script` and `convert_playwright_script`; and a best-practices
resource. `validate_script` runs the script with one VU for one iteration. `run_script` refuses a
duration above five minutes. These subcommands are extensions that k6 downloads on first use, so
the first run needs network access.

**38. Where do you not trust an AI-written script or an AI analysis?**
For scripts: `validate_script` can report `valid: true` for a script that throws a TypeError at
run time, because k6 exits 0 on a script exception. So I read stderr and check the request count
myself. I review every generated script for the usual mistakes: wrong executor for the workload,
no think time, hard-coded ids and secrets, data shared badly, no thresholds. For analysis: the
rule is that every claim cites a metric value, a log line or a trace, and I reject findings whose
numbers are not in the results. The comparison between runs is done with deterministic
arithmetic first; the model explains, it does not calculate.

## I. Scenario questions (39-40)

**39. You are given a new API and two days. Walk me through your performance test.**
Day one morning: understand the system and agree targets, using production numbers or SLOs, and
write the workload model on one page. Afternoon: script the two or three journeys that carry most
traffic, with checks, the `name` tag and data, and run a smoke test. Day two morning: a load test
at expected peak with thresholds and server metrics on a dashboard, then a stress run above peak
to find the first limit. Afternoon: investigate the worst finding with metrics and traces, and
write a short report: what was tested, pass or fail against targets, the limit found, evidence,
and the next step. I say clearly what was not tested.

**40. A test passed last sprint and fails now, but developers say nothing changed. What do you do?**
I check the test first, then the environment, then the application. Did the script, data or load
profile change, and did the load generator have problems (dropped iterations, high CPU)? Is the
environment the same: instance sizes, data volume, a noisy neighbour, a dependency that is slower?
I rerun the previous build with today's test to see whether the difference follows the build or
the environment. Then I compare the two runs endpoint by endpoint and bring the evidence, not an
opinion: this endpoint's p95 went from X to Y at the same rate, and here is the trace showing
where the time went.
