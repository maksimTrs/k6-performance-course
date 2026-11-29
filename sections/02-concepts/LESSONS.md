# Section 2: Performance testing concepts

Nine lessons. Seven are theory; two have a demo script that was run on the build box (output in `RUNLOG.md`).
No statistics are invented here. Where a lesson needs an outside fact, the source is named and the item is
marked VERIFY for the script writer.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 2.1 | Why performance fails in production: three real outage stories | theory | - | - | three short timelines |
| 2.2 | Latency, throughput, errors, saturation | theory + demo | (uses `05-test-types/final/05_breakpoint.js`) | `docker stats quickpizza-limited` beside the breakpoint run | all four signals moving in one run |
| 2.3 | Averages lie: percentiles, p95, p99, tail latency | demo | `final/03_averages_lie.js` | `k6 run final/03_averages_lie.js` | average 219 ms, median 21 ms, p95 2001 ms from the same 200 requests |
| 2.4 | Virtual users, iterations, requests per second | demo | `final/04_vus_iterations_rps.js` | `k6 run -e VUS=10 -e THINK=0.25 final/04_vus_iterations_rps.js` | predicted and measured request rate on two lines |
| 2.5 | Scalability: vertical, horizontal, where systems bend | theory + demo | (uses `05_breakpoint.js`) | `docker update --cpus 2 quickpizza-limited`, rerun the breakpoint | the limit NOT moving when CPUs are added |
| 2.6 | SLI, SLO, error budget: where thresholds come from | theory | - | - | one SLO turned into two threshold lines |
| 2.7 | The test types on one page | theory | `05-test-types/final/07_which_test_when.md` | - | six load shapes on one slide |
| 2.8 | Non-functional requirements: writing ones you can test | theory | - | - | a vague requirement rewritten into a testable one |
| 2.9 | The performance test plan template | theory (worksheet) | `final/09_test_plan_template.md`, `final/09_test_plan_quickpizza.md` | - | the template, then the plan filled in for QuickPizza |

## 2.1 Why performance fails in production: three real outage stories

Teaching points
- Performance failures are rarely "the code is slow". They are usually a limit nobody knew about, reached on
  the day traffic was highest.
- Pattern one, demand far above the plan: a launch or sale brings many times the expected traffic and the
  system has no tested behaviour above its design load.
- Pattern two, a dependency gives out first: the web tier scales, the database connection pool, a third-party
  API or a queue does not.
- Pattern three, slow degradation: a leak or a growing table makes each day a little slower until a normal
  Monday is enough to tip it over.
- In each story ask the same three questions: what was the load, what broke first, which test type would have
  shown it beforehand (spike, stress or breakpoint, soak).
- Outages cost more than the lost minutes: trust, support load, and engineers pulled off planned work.
- The aim of the course in one line: find the limit on a quiet Tuesday, on purpose.

Suggested stories (all three have public write-ups; **VERIFY every date and number against the source before
recording, and quote only what the source says**):
1. Pokémon GO launch, July 2016. Source: Google Cloud blog, "Bringing Pokémon GO to life on Google Cloud"
   (traffic versus the planned target). Pattern one. Test type: breakpoint and spike.
2. HealthCare.gov launch, October 2013. Sources: US GAO report GAO-14-694 and the HHS Office of Inspector
   General reviews (capacity planning and testing before launch). Pattern one and two. Test type: load and stress.
3. Slack outage of 4 January 2021. Source: Slack Engineering, "Slack's Outage on January 4th 2021"
   (first working day of the year, network and autoscaling under a sudden return of users). Pattern two.
   Test type: spike.

No demo. Three slides, each a timeline of load, first failure, lesson.

## 2.2 Latency, throughput, errors, saturation

Teaching points
- Four signals describe the health of any service. Three are seen from outside, one from inside.
- Latency: how long a request takes. In k6, `http_req_duration`. Always as percentiles.
- Throughput: how much work is done per second. In k6, `http_reqs` (rate) and `iterations`.
- Errors: the share of requests that failed. In k6, `http_req_failed` and failed checks.
- Saturation: how full the resource is (CPU, memory, connection pool, queue). k6 cannot see it. It comes from
  the system's own metrics (`docker stats` today, Prometheus and Grafana from Section 13).
- They move together. As load rises: throughput rises in a straight line, latency stays flat, then saturation
  reaches 100 %, latency climbs steeply, throughput stops rising, errors start.
- Measuring only one of them misleads: low latency with high errors is a broken system answering quickly.
- Latency measured by the load generator includes the network and k6's own work, so keep the generator healthy too.

Demo (real, numbers in `05-test-types/RUNLOG.md`): run `05_breakpoint.js` against the one-CPU QuickPizza with
`docker stats quickpizza-limited` in a second terminal. The viewer sees CPU go to about 100 %, then p95 pass
one second, then the first `500`s, then k6 abort at 110 to 130 requests per second (two runs).

## 2.3 Averages lie: percentiles, p95, p99, tail latency

Teaching points
- An average is only useful when the values are similar. Response times are not: most are fast, a few are very slow.
- A percentile is a statement about a share of requests: p95 = 300 ms means 95 % took 300 ms or less.
- The median (p50) is the typical request. The "tail" (p95, p99, max) is where unhappy users are.
- The same data can have a harmless average and a terrible p95.
- Tail latency multiplies: a page that makes many requests is likely to include at least one slow one.
- Do not average percentiles from different runs or machines. Compute them from the raw data or histograms.
- k6 prints avg, min, med, max, p(90), p(95) by default. Add p(99) with `summaryTrendStats`.
- Rule for this course: thresholds are written on p95 or p99, never on avg.

Demo (run): `final/03_averages_lie.js`. 200 requests to QuickPizza's `/api/delay` endpoint, every tenth one
taking 2 s and the rest 20 ms. Measured on the build box: average 219 ms, median 21 ms, p95 2001 ms,
p99 2002 ms, max 2002 ms.

## 2.4 Virtual users, iterations, requests per second

Teaching points
- A virtual user is one simulated person running the script in a loop. An iteration is one pass through the
  script. A request is one HTTP call. An iteration can make several requests.
- "Users" is the most misused word in load testing. Ask: concurrent users, or users per hour? Doing what, how often?
- With a fixed number of VUs: requests per second = VUs / (think time + response time) x requests per iteration.
- So the same 10 VUs can send 20 or 20,000 requests per second, depending only on think time.
- And when the server slows down, the same VUs send fewer requests. The test eases off exactly when the system
  is struggling. (This is the closed-model problem; Section 6 deals with it.)
- Size a test from the request rate the business needs, then work back to VUs.
- Concurrency is not throughput: 1,000 idle logged-in users cost memory, not CPU.

Demo (run): `final/04_vus_iterations_rps.js`, three runs. The script prints the predicted rate from the
formula next to the measured one. Measured: 5 VUs / 1 s think: predicted 10.0, measured 10.0; 10 VUs / 1 s:
19.9 and 19.9; 10 VUs / 0.25 s: 79.2 and 78.9.

## 2.5 Scalability: vertical, horizontal, where systems bend

Teaching points
- Scalability is how capacity changes when you add resources. It is not the same as speed.
- Vertical scaling: a bigger machine. Simple, has a ceiling, usually needs a restart.
- Horizontal scaling: more machines behind a load balancer. Needs stateless services and brings coordination costs.
- Ideal scaling is a straight line: twice the resources, twice the throughput. Real systems bend below the line.
- Why they bend: something shared. A database, a lock, a connection pool, a cache, one slow downstream service.
  Adding web servers does not help when the database is the limit.
- The "knee" is the point where latency turns upward. The capacity you can plan with is below the knee.
- Scaling takes time. Autoscaling that needs two minutes does not help with a ten-second spike.
- A breakpoint test before and after a change is how you measure scalability, not a guess from CPU counts.

Demo (run on the build box, numbers in `../05-test-types/RUNLOG.md`): the breakpoint test against the one-CPU
QuickPizza, then `docker update --cpus 2 quickpizza-limited`, `docker restart quickpizza-limited` and the same
test again. Measured: 1 CPU stopped at 110 and 130 requests per second, 2 CPUs at 130 and 142, 4 CPUs at 122,
no cap (16 cores) at 138. The limit did not move beyond the run-to-run spread, and the container never used
much more than one core. The application log names the step that fails: saving the pizza. The point on
screen: we bought four times the hardware and got nothing, because CPU was not the bottleneck. This is the
"something shared" bullet above, shown with real numbers. Put the CPU cap back afterwards:
`docker update --cpus 1 quickpizza-limited`.

## 2.6 SLI, SLO, error budget: where thresholds come from

Teaching points
- SLI, service level indicator: a measurement of what users experience. "Share of pizza requests answered in
  under 300 ms."
- SLO, service level objective: the target for that indicator over a period. "99 % over 30 days."
- SLA: a contract with consequences. Usually looser than the SLO. Not our subject.
- Error budget: what the SLO allows to go wrong. A 99.9 % availability SLO over 30 days allows about 43
  minutes of failure (30 x 24 x 60 x 0.001 = 43.2).
- A good SLI is a ratio of good events to all events, measured as close to the user as possible.
- A k6 threshold is an SLO checked during one test: `http_req_duration: ['p(99)<300']` and
  `http_req_failed: ['rate<0.01']`.
- No SLO yet? Measure today's behaviour with a load test, propose a target slightly worse than today, agree it
  with the product owner, tighten later.
- Do not use 100 %. It leaves no budget and nothing can ever be released.

No k6 demo here (thresholds are Section 7). On screen: one SLO sentence turned into two threshold lines.

## 2.7 The test types on one page

Teaching points
- Six test types, one script. Only the load shape and the question change.
- Smoke: minimal load, short. Does it work at all?
- Load: expected load, held. Do we meet the targets on a normal busy day?
- Stress: above expected load, in steps. How does it degrade, does it recover?
- Spike: a jump in seconds. Does it survive the shock?
- Breakpoint: a slow ramp with no planned top. Where is the limit?
- Soak: normal load for hours. Does it stay healthy?
- Start from the question you were asked, then pick the type. The full table, the running order and the common
  mistakes are in `sections/05-test-types/final/07_which_test_when.md`; Section 5 runs all six.

No demo. One slide with six small load-shape drawings.

## 2.8 Non-functional requirements: writing ones you can test

Teaching points
- "The system must be fast" cannot be tested, so it cannot fail, so it is not a requirement.
- A testable performance requirement has five parts: the operation, the load, the measure, the target, and the
  conditions.
- Template: "With [load] of [workload], [percentile] of [operation] complete in under [time], with fewer than
  [x %] errors, on [environment], with [data volume]."
- Example for QuickPizza: "At 50 pizza recommendations per second, 95 % complete in under 300 ms and fewer than
  0.5 % fail, on the one-CPU container with a fresh database."
- Use percentiles, not averages, and state the load as a rate, not only as "users".
- Cover more than speed: throughput, error rate, resource use (CPU under 70 % at expected load), recovery time
  after a spike, behaviour over 8 hours.
- Where the numbers come from: production monitoring, business forecasts, SLOs, and, for a new system, a first
  measurement.
- Each requirement maps to a test type and a threshold. If you cannot say which, rewrite the requirement.

No demo. On screen: three vague requirements rewritten with the template.

## 2.9 The performance test plan template (worksheet)

Teaching points
- A plan is one or two pages. Its job is to make people agree before the test, not to be filed.
- It answers: what are we testing and why now, what is out of scope, where, with what load, what counts as a
  pass, what could go wrong, who needs to know.
- Scope is the part people skip. Say which journeys are in, and which third parties are stubbed.
- The environment section is honest about differences from production (size, data, network).
- Entry criteria: functional tests green, monitoring working, test data loaded, smoke test green.
- Exit criteria: the thresholds, written exactly as they will be in the script.
- The report is promised in the plan: who gets it, and what decision it supports.

Template (copy and fill in)

```
PERFORMANCE TEST PLAN: <system>, <date>, <owner>

1. Why now           the change or event that triggers the test, and the decision the result will support
2. Scope             journeys in: ...          journeys out: ...          stubbed dependencies: ...
3. Environment       URL, size compared with production, data volume, how it is reset
4. Workload          per journey: share of traffic, request rate at peak, think time, source of these numbers
5. Tests             type | load shape | duration | question it answers
                     smoke | 3 VUs flat | 30 s | does the script work
                     load  | ...
6. Pass criteria     the thresholds, as they appear in the script
                     http_req_duration p(95) < ... ms, http_req_failed rate < ..., checks rate > ...
7. Monitoring        dashboards and who watches them during the run
8. Data              accounts, test data, how it is created and removed
9. Risks             shared environment, third-party limits, cost, data that cannot be undone
10. People           who approved, who must be told, who to call to stop the test
11. Schedule         date, window, order of tests
12. Report           audience, format, date
```

Worked example for the course (QuickPizza): why now = first release; scope = browse quotes and order a pizza;
environment = one container on localhost, in-memory database reset by restart; workload = 50 concurrent users,
about 50 requests per second; tests = the six files in Section 5; pass = p95 under 500 ms, errors under 1 %.
