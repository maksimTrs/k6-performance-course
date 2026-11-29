# 2. Prompts for planning: requirements, SLOs and the test plan

Lesson 28.2. Research and sources: `recordings/research/28.2.md`.

The one rule of this chapter: **the model drafts and questions; people decide the numbers.** An SLO or a
requirement is agreed by the product owner and engineering. A model that "suggests p95 under 500 ms" is quoting a
blog post, not your users. Every prompt here forces the model to show where each number came from.

---

### P2.1 Interview the stakeholder
**When to use:** before any test exists, to collect what the business actually needs.
**Attach:** the product name and who you are interviewing.

```text
You are helping me prepare a performance test for {{SYSTEM_NAME}}. I am about to interview {{ROLE, e.g. the product
owner}}. Act as the interviewer: ask me ONE question at a time and wait for my answer before the next one.
Cover, in this order: the user journeys that matter most and why; the busiest moments of the year, week and day
(campaigns, month end); what users see when it is slow and how long they will wait; whether it is better to be slow
or to refuse requests under overload; which data is sensitive or must not be created in tests (payments, emails);
any contract, regulation or published promise about speed or availability.
Record my answers word for word in a running list. Do not turn them into numbers or thresholds yet. When I say
"done", print the list grouped by topic, and a second list "still unknown".
```

**Good output:** one question per turn; at the end, verbatim answers and an honest "still unknown" list.
**Check before you trust it:** the final list must contain no numbers that nobody said. Read it back to the
stakeholder.

### P2.2 Requirement or wish? Classify every sentence
**When to use:** you have a PRD, a contract, a ticket or marketing copy and need to know what is testable.
**Attach:** the document text.

```text
<document>
{{PASTE THE PRD / CONTRACT / TICKET}}
</document>

Find every sentence in the document that says something about speed, capacity, availability, errors or limits.
For each one output a row: quote (exact words) | type | why | what is missing to make it testable.
Type is one of: REQUIREMENT (release is blocked if it fails, and the document says so or implies a contract),
GOAL (desired but not blocking), NOT TESTABLE (vague words like "fast", "scalable", "instant").
"What is missing" names the parts a testable statement needs: the metric, the statistic (average, p95, p99), the
limit, where it is measured (client or server), under what load, over what time window, and who owns it.
Do not invent any of the missing parts. End with the questions I should ask, one per NOT TESTABLE or incomplete row.
```

**Good output:** a table with exact quotes, most rows showing several missing parts, and a short question list.
**Check before you trust it:** every quote is in the document word for word (search for it). Nothing marked
REQUIREMENT without a reason you agree with.

### P2.3 Make a statement testable
**When to use:** after P2.2, for each statement you want to turn into a test.
**Attach:** the statement and the answers you collected.

```text
Statement: "{{e.g. Checkout must handle 2,500 concurrent users with a 3 second average response}}"
What we know: {{ANSWERS FROM THE STAKEHOLDER, PRODUCTION NUMBERS, OR "nothing yet"}}

Rewrite it as a testable requirement with these fields: journey or endpoint; metric; statistic (prefer a percentile
over an average, and explain in one sentence why); limit with unit; measured where (k6 on the client, or the
server's own histogram); load condition in units (requests or iterations per second, or concurrent sessions,
and why that unit); time window; data set; owner.
Fill a field only from the statement or from "What we know". Every other field: write "TO CONFIRM" and give one
example of a reasonable value, clearly labelled as an example.
Then explain any trap in the original wording, for example "concurrent users" is not the same as k6 virtual users,
and an average hides the slow tail.
```

**Good output:** a field list where the unconfirmed fields say TO CONFIRM, and a short paragraph of traps.
**Check before you trust it:** no field filled with a number you did not supply. The load condition has a unit.

### P2.4 Write the SLIs and SLOs as a document
**When to use:** the team has agreed targets and wants them written down properly.
**Attach:** the agreed targets (from a meeting, a ticket).

```text
<agreed>
{{THE TARGETS PEOPLE AGREED, WITH WHO AGREED AND WHEN}}
</agreed>

Write an SLO document in Markdown with these sections: Service and owner; Journeys covered; For each SLI: the
definition as "good events / valid events", how it is measured (which tool, which metric), and what that measurement
misses (for example: server metrics miss requests that never reached the server); SLO target and window; Error budget
in words; Rationale (copy from <agreed>, or write "not given"); Review date; Approvers.
Use only the values in <agreed>. Leave a visible "____" blank for anything not given. Do not propose new targets.
```

**Good output:** a document with blanks where information is missing, and honest "what it misses" lines.
**Check before you trust it:** compare every number with `<agreed>`. Ask an approver to sign the approvers line.

### P2.5 Turn approved SLOs into k6 thresholds
**When to use:** SLOs are approved; you need the `thresholds` block for the test.
**Attach:** the SLO table and the route names used in your scripts.

```text
<slos>
{{THE APPROVED SLO TABLE: journey or route, statistic, limit, error rate}}
</slos>
<route_names>
{{THE name TAGS YOUR SCRIPT SETS, e.g. "GET /api/products", "POST /api/orders"}}
</route_names>

Write a k6 (v{{K6_VERSION}}) `thresholds` object that implements the SLOs. Rules: use only numbers from <slos>;
per-route limits use sub-metrics with the exact name tags from <route_names>, e.g.
'http_req_duration{name:POST /api/orders}'; add `checks: ['rate>0.99']`-style rules only if an SLO asks for it and
say so; browser vitals only as browser_web_vital_lcp, browser_web_vital_inp, browser_web_vital_cls.
After the code, a table: threshold line | SLO row it implements. Then list the SLOs a single load test CANNOT verify
(for example a 30-day availability target) and why. Do not add thresholds that no SLO asks for; suggest them
separately under "extra safety rules you might want", unlabelled numbers not allowed.
```

**Good output:** a compact thresholds object, a mapping table, and an honest "cannot verify" list.
**Check before you trust it:** run a smoke test with the block and confirm every sub-metric appears in the summary with
data; tighten one limit on purpose and confirm k6 exits 99.

### P2.6 Goals to test types
**When to use:** deciding which tests to run (smoke, average load, stress, spike, soak, breakpoint).
**Attach:** the goals in plain words.

```text
Our goals, in plain words: {{e.g. "survive Black Friday", "find out how many orders per second one pod can take",
"check memory does not grow over a working day"}}

For each goal, pick the test type (smoke, average load, stress, spike, soak, breakpoint) and give: why this type
answers the goal; the k6 executor family (VU-based or arrival-rate) and why; what this test will NOT tell us; and how
long it typically runs. Then give the order to run them, starting with a smoke test, and say what result in each test
would make us stop before the next. Use no load numbers; I will supply them from the workload model.
```

**Good output:** one row per goal, an order that starts with smoke, honest "will not tell us" lines.
**Check before you trust it:** compare with the test-type definitions in the course (section on test types). No load
numbers appear.

### P2.7 Draft the test plan
**When to use:** you have goals, SLOs and a workload model and need the plan document the team signs.
**Attach:** everything you have, each in its own tag.

```text
<goals>{{...}}</goals>
<slos>{{...}}</slos>
<workload_model>{{THE TABLE FROM THE WORKLOAD PROMPTS, OR "not ready"}}</workload_model>
<environment>{{WHERE THE TEST RUNS, HOW IT DIFFERS FROM PRODUCTION}}</environment>

Write a performance test plan in Markdown with these sections: Objectives (each with an owner); Scope in and out;
Journeys and test data; Environment and its differences from production, with the risk each difference creates;
Load profiles per test (every number tagged with its source: workload model, SLO, stakeholder, or ASSUMPTION);
Pass/fail criteria (from <slos> only); What we monitor during the run (client metrics, server metrics, logs, traces);
Entry criteria (what must be true before we start); Exit criteria; Risks; Schedule; Sign-off (blank names).
Never fill a number without a source tag. If <workload_model> says "not ready", leave the load profiles as blanks.
```

**Good output:** a plan where every number carries a source tag and the sign-off is blank.
**Check before you trust it:** run P2.8 on it.

### P2.8 Audit where every number came from
**When to use:** on any plan, SLO doc or report before it goes to people.
**Attach:** the document.

```text
<document>
{{THE PLAN OR SLO DOCUMENT}}
</document>

List every number in the document (durations, rates, percentages, counts, sizes). For each: the number | the
sentence it is in | its source as stated in the document (stakeholder, production data, workload model, SLO,
default, guess, none) | risk if it is wrong. Flag in a separate list every number that looks like a common industry
default (for example 500 ms, 1%, 2 seconds, 100 users) but is presented as agreed. Do not change the document.
```

**Good output:** a full list; defaults presented as agreed are flagged.
**Check before you trust it:** count the numbers yourself in one section; the model must not have skipped any.

### P2.9 Plan critic: the three weakest assumptions
**When to use:** the plan is drafted and you want to find its holes cheaply.
**Attach:** the plan.

```text
<plan>
{{THE TEST PLAN}}
</plan>

Name the three assumptions in this plan that are most likely to be wrong and would change the result the most.
For each: quote it; say what would happen to the test's conclusion if it were wrong; and give the cheapest check
that would confirm or refute it before the full test (a production query, a smoke test, a question to a named role).
No other comments.
```

**Good output:** exactly three, each with a concrete, cheap check.
**Check before you trust it:** you are the judge here; this prompt finds questions, not answers.

---

Ideas credited (our wording throughout): the interview and requirement/goal split follow Microsoft patterns &
practices, *Performance Testing Guidance for Web Applications* (ch. 9-10); SLI/SLO documents and "what the
measurement misses" follow the Google SRE workbook (Implementing SLOs); thresholds as SLOs and the per-endpoint rule
follow the k6 thresholds docs and Grafana's `k6-test-planner` / `slo-design` skill references (credited, not copied:
AGPL-3.0); the "ask first" step follows Grafana's elicitation approach and Anthropic's prompt guidance.
