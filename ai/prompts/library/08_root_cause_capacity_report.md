# 8. Prompts for root cause, capacity and the stakeholder report

Lesson 28.8. Research and sources: `recordings/research/28.8.md`. Worked examples: section 25 (root-cause hypotheses
verified with the Grafana MCP server; the stakeholder report draft), section 18 (capacity).

The rules of this chapter. **Hypotheses before queries**, each with the one observation that would prove it wrong (the
classic troubleshooting method; it also stops "querying until something agrees"). **Confirmed needs two kinds of
evidence** (a metric and a trace, or a trace and a log line). **The model drafts, a person signs.** Published systems
that use AI for incident root cause keep the model on a narrow job and still get it wrong often; an assistant that is
always confident is a warning sign.

---

### P8.1 Hypotheses with kill-queries (no conclusions yet)
**When to use:** a test shows a symptom (a slow route, errors) and you want a disciplined investigation.
**Attach:** the symptom with numbers, the per-route table, the data sources you have.

```text
Symptom: {{e.g. in run X, p95 of GET /api/products/{id}/recommendations went from 56 ms to 2961 ms; other routes
unchanged; 0% errors}}.
<route_table>{{per route: rate, error rate, p50, p95 for baseline and candidate}}</route_table>
Data sources: {{e.g. Prometheus (uid prometheus): app and outbound HTTP histograms, connection pool gauges; Loki (uid
loki): app logs; Tempo (uid tempo): traces; Pyroscope (uid pyroscope): CPU profiles}}. Test window {{START}}-{{END}}.

Do not query anything and do not name a cause yet. List 3 to 5 hypotheses, most likely first. For each: what it says;
the ONE query or observation that would REJECT it (exact PromQL / LogQL / TraceQL or the tool you would call, with the
window); and the value you would expect if the hypothesis were true. Include at least one hypothesis that blames the
test itself (load generator saturated, script changed, wrong target). Then stop.
```

**Good output:** 3-5 hypotheses, each with a runnable kill-query and an expected value, one test-side hypothesis.
**Check before you trust it:** the queries use names that exist (P7.1). Keep this list; it is what P8.2 checks against.

### P8.2 Run the checks and grade each hypothesis
**When to use:** after P8.1. In Claude Code with mcp-grafana, the assistant runs the kill-queries; in a chat, you run
them and paste the results.
**Attach:** the hypothesis list and (in a chat) the query results labelled E1, E2...

```text
<hypotheses>{{THE LIST FROM P8.1}}</hypotheses>
{{IN CLAUDE CODE: Run each kill-query with the Grafana tools over the window. Label each result E1, E2, ... and show
the query you ran. At most 12 tool calls.}}
{{IN A CHAT: <evidence> E1: ... E2: ... </evidence>}}

Grade every hypothesis: REJECTED (cite the evidence id and value that rejects it), CONFIRMED (only with two different
kinds of evidence, for example a metric AND a trace id, each cited), or OPEN (not enough evidence, or the query was not
run: an unrun query never rejects anything). For a CONFIRMED one, give a trace id I can open. Do not propose a fix.
Every query must select the system under test by its service, job or instance label (shared stacks hold other copies
of the same app); name that label value next to each result.
```

**Good output:** a grade per hypothesis with evidence ids; usually several REJECTED; at most one CONFIRMED, with a
trace id.
**Check before you trust it:** open the trace id and one log line yourself. Re-run one kill-query in Grafana Explore.
In the course test (RUNLOG T15) the grading was right, but two pieces of evidence came from ANOTHER copy of the shop
on the same stack (`service_name="a7-slowshop"`): the label rule above was added after that run.

### P8.3 USE and RED sweep plan
**When to use:** before or during an investigation, to make sure no resource was skipped.
**Attach:** the architecture as a list.

```text
Our system: {{e.g. 2 app pods (Spring Boot) -> PostgreSQL connection pool (max 10) -> PostgreSQL; outbound HTTP client ->
supplier API; Redis cache; the k6 load generator machine}}.

Make two checklists. RED, per user-facing route: Rate, Errors, Duration, and the metric that measures each in our
stack. USE, per resource (CPU, memory, each pool, each queue, each outbound client, the load generator): Utilisation,
Saturation, Errors, and the metric that measures each. Where we have no metric, write "no metric" and what to add.
Output two tables. No conclusions.
```

**Good output:** two tables with honest "no metric" cells.
**Check before you trust it:** confirm a few metric names exist (P7.1 discovery).

### P8.4 Is it the system, the test or the platform?
**When to use:** one run failed and a similar one passed.
**Attach:** metadata of both runs and load-generator stats.

```text
<passing_run>{{metadata: script hash, k6 version, target, environment flags, options, LG CPU and memory, start time}}</passing_run>
<failing_run>{{same}}</failing_run>

List every difference. Attribute the failure to TEST (script, data, options changed), LOAD GENERATOR (CPU above about
80%, network limits, dropped iterations), PLATFORM (environment, shared neighbours, network), or SYSTEM UNDER TEST, with
the evidence for each. If the load generator was saturated, the verdict is INCONCLUSIVE: the numbers measured k6, not
the system. Use only the data given.
```

**Good output:** a difference list and one attribution with evidence, or INCONCLUSIVE.
**Check before you trust it:** check LG CPU yourself (the course records it in the run metadata).

### P8.5 Little's law sanity check
**When to use:** numbers from a test or from production that "feel wrong"; sizing a pool or a VU count.
**Attach:** the three quantities and where they came from.

```text
Measured over a steady period of {{DURATION}}: throughput λ = {{X}} per second ({{SOURCE}}), mean time in system
W = {{Y}} seconds ({{SOURCE}}), concurrency L = {{Z}} ({{SOURCE, e.g. VUs busy, active requests gauge}}).

Check Little's law L = λ x W with the arithmetic shown. If they disagree by more than about 10%, list the likely
reasons (not steady state, mixing mean and percentile, think time counted in one number and not the other, a closed
model where slower responses cut throughput). Then say what L would be at {{TARGET_RATE}} per second if W stays the
same, and if W doubles. Only these inputs; label anything else ASSUMPTION.
```

**Good output:** the arithmetic, a pass/fail of the identity, a short "what if" table.
**Check before you trust it:** redo the multiplication.

### P8.6 Capacity from a step test (fit plan, then a statement)
**When to use:** you ran a stepped or ramping-arrival-rate test and want "how much can one instance take?".
**Attach:** throughput and p95 at each steady step.

```text
<steps>
{{load level (target rate or VUs) | achieved throughput per second | p95 ms | error rate — one row per steady step}}
</steps>
SLO: {{e.g. p95 < 500 ms and errors < 1%}}. Instances during the test: {{N}}.

1. Find the highest step that met the SLO; that is the measured capacity per instance at the SLO (divide by N).
2. If there are at least 6 steady steps, write Python code that fits the Universal Scalability Law
   (throughput = λ·N / (1 + α(N−1) + βN(N−1))) and reports α, β and the load at peak throughput, with the caveats.
   With fewer than 6 steps, do not fit; say how many more steps we need.
3. Write a capacity statement as intent: "To serve {{FORECAST}} per second at the SLO with {{REDUNDANCY, e.g. N+1}}, we
   need ... instances", quoting each input. The forecast must come from me; if I gave none, leave it as a blank.
```

**Good output:** the capacity at the SLO from the data, a fit only when allowed, a statement with blanks where honest.
**Check before you trust it:** the chosen step really met both SLO parts; run the fit code yourself.

### P8.7 The stakeholder report (draft)
**When to use:** a decision-maker needs the result. Feed ONLY verified findings (P8.2 output, P6.1 output after its
checks), never raw data.
**Attach:** the verified findings and the scope.

```text
<findings>{{VERIFIED FINDINGS, EACH WITH ITS NUMBERS AND EVIDENCE IDS}}</findings>
<scope>{{WHAT WAS TESTED, WHAT WAS NOT, ENVIRONMENT, DATE}}</scope>
Audience: {{e.g. the shop owner deciding whether to run the sale}}.

Write a one-page DRAFT in plain words: a headline; the decision we recommend (GO, NO-GO or GO WITH CONDITIONS) and the
condition; what it means for users in their words (say "19 out of 20 requests" instead of p95, once); what we did not
test and why that matters; what we recommend next; open questions; and a last line "Reviewed and approved by: ____
date: ____". Rules: every number must appear in <findings>; no invented traffic, revenue or user counts; never round a number into a new one (no "about three seconds"); never call a cause certain
unless the findings do; choose the
lowest severity that fits; no jargon (VU, threshold, latency, throughput). Label the top "DRAFT written with AI
assistance".
```

**Good output:** one page, plain words, numbers only from the findings, an empty sign-off line.
**Check before you trust it:** run P8.8 on it, then a named person reads, edits and signs.

### P8.8 Audit the report against the findings
**When to use:** always, on P8.7's draft, in a new chat.
**Attach:** the draft and the findings.

```text
<findings>{{SAME AS P8.7}}</findings>
<draft>{{THE REPORT DRAFT}}</draft>

Map every sentence of the draft that makes a claim to a finding id. List sentences with no supporting finding, numbers
not present in <findings>, any severity word stronger than the evidence ("critical", "will crash"), and anything in
scope that the draft forgot to say was not tested. Do not rewrite.
```

**Good output:** a mapping with a short list of problems.
**Check before you trust it:** fix each listed problem by hand.

### P8.9 One set of findings, three audiences
**When to use:** the same result goes to a PR, a manager and the team chat.
**Attach:** the verified findings.

```text
<findings>{{VERIFIED FINDINGS}}</findings>

Write three versions: (1) a PR comment for engineers (facts table first: route, metric, baseline, candidate, change;
then two sentences); (2) a five-line summary for a manager (decision, risk to users, next step); (3) a two-line chat
status. The numbers must be identical in all three; use only numbers from <findings>. Mark the PR comment's prose
"AI summary, checked against the data".
```

**Good output:** three lengths, identical numbers.
**Check before you trust it:** compare the numbers across the three versions.

### P8.10 Blameless postmortem from an investigation
**When to use:** a test found a real problem that also hit (or would have hit) production, and the team writes it up.
**Attach:** the tool log of the investigation (queries, results, times) and your notes.

```text
<investigation_log>{{THE QUERIES AND RESULTS WITH TIMESTAMPS, e.g. investigation.json}}</investigation_log>
<notes>{{WHAT PEOPLE DID AND WHEN}}</notes>

Step 1: build a timeline (time | what was observed or done | source) using only these inputs. Step 2: from the timeline
only, draft a blameless postmortem: summary, impact (from the data; "unknown" if not measured), contributing factors
(systems and processes, never people), what went well, what was lucky, and action items with the owner and due date
left blank for the team. No guesses about intent. Label it DRAFT.
```

**Good output:** a sourced timeline, then a postmortem with blanks for owners.
**Check before you trust it:** each timeline row points to a log entry or note; the team fills the owners.

---

Ideas credited (our wording throughout): hypotheses with disconfirming tests and blameless postmortems follow the Google
SRE book (Effective Troubleshooting; Postmortem Culture); USE follows Brendan Gregg and RED follows Tom Wilkie; Little's
law (Little, 1961); the Universal Scalability Law follows Neil Gunther; capacity "as intent" follows the SRE book's
capacity planning chapters; the report structure and conservative severity follow Grafana's `k6-perf-test-website`
reporting reference (AGPL-3.0; idea credited) and the UK Health Security Agency report template (OGL v3.0); the narrow-job
caution follows published work on AI root-cause analysis (Microsoft RCACopilot; Meta's AI-assisted incident response).
