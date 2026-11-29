# Performance test plan: QuickPizza, first release, course team

A filled-in example of 09_test_plan_template.md. Every number comes from a real run in this repository
(sections/05-test-types/RUNLOG.md, apps/quickpizza/README.md).

## 1. Why now
First release. The result decides whether the pizza recommendation endpoint can go live at the expected load.

## 2. Scope
- Journeys in: read quotes, get a pizza recommendation (POST /api/pizza).
- Journeys out: ratings, user sign-up, the admin pages.
- Stubbed dependencies: none; QuickPizza has no third party in this path.

## 3. Environment
QuickPizza on http://localhost:3343: one container limited to 1 CPU and 256 MB, smaller than production on
purpose. In-memory database, reset by restarting the container before every test.

## 4. Workload
Expected busiest hour: 50 concurrent users with 1 s of think time, about 36 requests per second on average
(measured in the load test run). Source: a first measurement; there is no production traffic yet.

## 5. Tests
| Type | Load shape | Duration | Question it answers |
|---|---|---|---|
| smoke | 3 VUs flat | 30 s | does the script work? |
| load | ramp to 50 VUs, hold, ramp down | 2 min | do we meet the targets on a busy day? |
| stress | steps of 50, 100, 200 VUs | 3 min | how does it degrade above normal? |
| spike | 10 to 300 VUs in 5 s | about 1 min | do we survive a sudden jump? |
| breakpoint | 10 to 310 requests/s ramp | until a threshold stops it | where is the limit? |
| soak | 25 VUs flat | 4 min here (hours in real life) | does it stay healthy over time? |

## 6. Pass criteria
http_req_failed: ['rate<0.01']
http_req_duration: ['p(95)<500']
checks: ['rate>0.99']

## 7. Monitoring
`docker stats` for the container; from later sections the Grafana dashboards "k6 test run" and
"Host and containers". The test author watches during the run.

## 8. Data
The built-in demo token; no accounts created. Nothing to remove: a restart wipes the database.

## 9. Risks
The one-CPU copy shares the machine with other containers; the breakpoint test is meant to break it,
so it never runs against port 3333 that other work uses.

## 10. People
Approved by the course team; nobody else shares this machine; Ctrl+C stops any test.

## 11. Schedule
Smoke, then load, then stress and spike, then breakpoint, soak last.

## 12. Report
For the course team: one page with the six results and the breakpoint rate. Decision: go live or not.
