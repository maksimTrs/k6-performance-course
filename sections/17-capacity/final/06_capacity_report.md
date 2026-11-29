# The capacity report (template)

Copy this file, replace every `<...>`, delete the hints in italics. One page. A filled-in example with the
build-box numbers is in `../assignments/solution.md`.

---

# Capacity report: `<service>` `<version>`, `<date>`

## 1. The answer
*One sentence a manager can repeat. Number first.*

One instance serves **`<N>` requests per second** inside the SLO. For the planned peak of `<P>` requests
per second we need **`<I>` instances** (`<I-1>` for the load plus one spare). At today's traffic that is
`<X>` percent utilisation.

## 2. What "inside the SLO" means
| SLO | Limit |
|---|---|
| p95 response time | `<ms>` |
| failed requests | `<percent>` |
| dropped iterations in the test (test validity) | under 1 percent of a step |

## 3. How it was measured
- Test: staircase (`01_breakpoint_to_capacity.js`), `<start>` to `<end>` requests per second in steps of `<step>`, `<hold>` s per step, 10 s warm-up.
- Workload mix: `<70 percent product list (20 rows), 30 percent product page>`. *The number belongs to this mix.*
- System under test: `<instance size: CPU, memory>`, `<database size and where it ran>`, data volume `<rows>`.
- Load generator: `<machine>`, CPU during the run `<percent>` *(under 80, or the numbers measure k6)*.
- Run id / files: `<testid>`, `<summary file>`.

## 4. Results
| Requests per second | p95 ms | failed % | dropped | inside SLO |
|---|---|---|---|---|
| `<step>` | | | | yes / no |

Capacity number: the last row with "yes" = **`<N>`**. First failure: `<step>` because `<p95 / errors / dropped>`.

## 5. Scaling
| Instances | Capacity (req/s) | Factor |
|---|---|---|
| 1 | `<N1>` | 1.00 |
| 2 | `<N2>` | `<N2/N1>` |

Efficiency `<N2/N1/2>`. What is shared and limits the next instance: `<database CPU / lock / load balancer>`,
seen in `<panel or command>`.

## 6. Plan
| Input | Value |
|---|---|
| Peak today | `<req/s>` (source: `<monitoring link>`) |
| Growth until `<date>` | `<percent>` |
| Headroom at peak | `<percent>` |
| Spare instances | 1 (N+1) |

Output of `02_headroom_plan.py`: `<paste the eight lines>`

## 7. Cost
Output of `05_cost_per_request.py`: `<paste>`. *State the price source and that database and network are not included.*

## 8. Limits of this test
- *What the mix leaves out (writes? logins? large pages?).*
- *What was smaller than production (data, network distance, number of instances).*
- *What we did not test (soak, failover, autoscaling delay: see the autoscaling lesson).*

## 9. What breaks first, and the next step
`<the first limit we hit and the one change that would move it>`
