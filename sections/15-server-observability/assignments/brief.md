# Section 15 assignment: prove where the time goes

## The situation

`mystery_load.js` runs 90 seconds of normal shop traffic against SlowShop. From second 30 to second 70
something goes wrong on the server. Nobody tells you what. Your job is to find it and **prove** it with
data, the way you would in a real performance review.

Do not read the helper function at the bottom of `mystery_load.js`, and do not call `/admin/faults`.
That would be reading the answer sheet.

## Run it

```bash
cd sections/15-server-observability/assignments
source ../../../stack/observability/k6-otel.env
k6 run -o opentelemetry --tag testid=mystery-1 mystery_load.js
```

SlowShop must run with the agents from lesson 15.2, and the stack from lesson 14.2 must be up.

## What to hand in

One page, `my_answer.md`, with five short parts. Each part needs one number or one screenshot, and the
query or panel it came from.

1. **Symptom (client side).** Which request got slower, by how much, and when? Use the *k6 test run*
   dashboard. Give the p95 before and during.
2. **Agreement (server side).** Does the server measure the same thing for the same route at the same
   time? Use the *SlowShop service* dashboard. If the server did NOT see it, the problem is not in the server.
3. **Resource (USE).** Go through CPU, heap, GC, the connection pool, Tomcat threads, the app executor,
   Postgres, Redis. Name the ONE resource that is saturated (something is queueing) and the ones you ruled
   out. "Ruled out" needs a number too.
4. **One request (trace).** Find one slow trace of this run with TraceQL. List its spans and their
   durations. Where inside the request is the time: in a database statement, in a call to another service,
   or in none of the child spans?
5. **Conclusion.** One sentence a developer can act on: what is slow, why, and what you would change.
   Then one sentence on how you would prove the fix worked.

## Rules of evidence

- A claim without a query is an opinion.
- Rule things out on purpose. "The database is fine" is a finding; write down the number that shows it.
- Use the test id. Every query should be about run `mystery-1`, not about "the last 15 minutes".
- If two signals disagree, say so. Do not pick the one that fits your guess.

## Hints (open only if stuck)

<details><summary>Hint 1</summary>
Only one endpoint is affected. The panel "p95 by request name" shows which.
</details>

<details><summary>Hint 2</summary>
In the slow trace, add up the child spans. Compare with the parent.
</details>

<details><summary>Hint 3</summary>
Time that is in no child span and not on the CPU is time spent waiting inside the application. Which row
of the SlowShop dashboard is about waiting for threads?
</details>

The solution, with the real numbers from the build box, is in `solution/answer.md`; `solution/evidence.sh`
collects all of it through the APIs.
