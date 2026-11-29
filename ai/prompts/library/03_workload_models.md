# 3. Prompts for workload models from logs and analytics

Lesson 28.3. Research and sources: `recordings/research/28.3.md`.

The one rule of this chapter: **the model writes the query or the code; a tool computes the numbers.** Never paste
ten thousand log lines and ask "what is our peak rate?". The model will sample, round and sometimes invent. Ask it
for the query, run the query, and paste back only the results. And redact before anything leaves your machine.

---

### P3.1 Redact a log sample before you show it to a model
**When to use:** always, before any log line, HAR or analytics export goes into a prompt.
**Attach:** the log FORMAT (one line with fake values) and the kinds of personal data in it.

```text
Here is the format of our access log, with fake values:
{{ONE EXAMPLE LINE, e.g. 203.0.113.7 - - [12/Mar/2026:10:00:01 +0000] "GET /api/orders/123?token=abc HTTP/1.1" 200 512 0.041 "Mozilla/5.0" "user@example.com"}}

Write a Python 3 script (standard library only) that reads the log from stdin and writes a redacted copy to stdout:
replace IP addresses with a stable hash (same IP, same hash) so sessions still group; replace e-mail addresses,
tokens, session ids, query-string values and anything that looks like a card number with fixed placeholders; keep
method, path, status, sizes, durations and timestamps unchanged; collapse numeric and UUID path segments to {id}.
Print a count of replacements per kind to stderr. Include three test lines and the expected output as a doctest.
Do not ask me for real log lines.
```

**Good output:** a short script with doctests that pass (`python3 -m doctest redact.py -v`).
**Check before you trust it:** run it on a real extract and `grep` the output for `@`, long digit runs and `token=`.
Look at ten lines yourself. Only the redacted file goes near a model.

### P3.2 Write the queries that measure the traffic
**When to use:** you have logs in a store (Loki, a SQL warehouse, files) and need the facts of a workload model.
**Attach:** where the logs live and the field names.

```text
Our request logs are in {{STORE: Loki / PostgreSQL / BigQuery / plain files}}.
Fields (names exactly as stored): {{e.g. ts, method, route, status, duration_ms, session_id}}.
{{FOR LOKI: the stream selector, e.g. {service_name="shop"}, and whether the lines are JSON or logfmt}}
Time window to study: {{START}} to {{END}} ({{TIMEZONE}}), which includes {{THE BUSY EVENT, e.g. the spring sale}}.

Write the queries (not the answers) for:
0. a classification of every line: user API request, page view, static file (scripts, styles, images), health check,
   bot or monitor (by path and user agent), with the count of each class; questions 1 to 5 use API requests and page
   views only, and the excluded classes are reported separately with their counts;
1. requests per second by route, in 1-minute buckets, over the whole window;
2. the busiest hour and the busiest single minute, with their timestamps;
3. the share of each route in the busiest hour;
4. status code mix per route;
5. p50, p95 and p99 duration per route in the busiest hour (computed from all requests, never by averaging
   per-minute percentiles).
For each query: one sentence on what it returns, and its unit. Group routes by template (an id becomes {id}) inside
the query. If a field I named is not enough for a question, say which field is missing. Do not invent results.
```

**Good output:** a classification query, five runnable queries with units; a note where a field is missing.
**Check before you trust it:** run each query; a hand check on one minute (count lines in that minute yourself) must
agree. Check that route names in the result contain no ids. In the course test, the first version of this prompt did
not ask for step 0, and the model counted health checks, bots and static files as traffic; its busiest minute came out
at 170 requests per second against 141.67 for real user traffic (see RUNLOG.md next to this library).

### P3.3 From query results to a workload table
**When to use:** you ran P3.2 and have the numbers.
**Attach:** the query RESULTS (small tables), not the raw logs.

```text
<results>
{{PASTE THE RESULT TABLES FROM THE QUERIES, WITH THE QUERY NAME ABOVE EACH}}
</results>

Build the workload model table: journey or route | share of traffic in the busiest hour | rate at the busiest minute
(per second) | rate at the busiest hour average (per second) | p95 duration from <results> | source row.
Rules: use only numbers in <results>; compute every derived number in a short Python snippet that I can run, and show
the snippet; shares must add up to 100% (say if rounding makes them 99 or 101); state the ratio busiest minute /
hour average, because it tells us how bursty the traffic is. If something we need is not in <results>, write
"missing" in that cell.
```

**Good output:** a table, a snippet that reproduces it, a burstiness ratio, "missing" where honest.
**Check before you trust it:** run the snippet. Shares sum to about 100%. Every number points to a result row.

### P3.4 Sessions, journeys and think time
**When to use:** the test must replay user journeys, not single endpoints.
**Attach:** the field list (with a session or user key) and the store.

```text
Logs: {{STORE}}, fields {{FIELDS, incl. a session or user key}}. Assets (images, css, js) are {{HOW TO RECOGNISE THEM}}.

Write the code or queries (I will run them) to:
1. build sessions: same {{SESSION_KEY}}, a gap of more than 30 minutes starts a new session (say if our data has a
   better session key);
2. list the 10 most common journeys as sequences of route templates, with their share of sessions;
3. measure think time: the gap between one meaningful request and the next inside a session, excluding assets,
   as p25 / p50 / p75 / p95 in seconds per step;
4. measure where sessions end (abandonment points);
5. count sessions started per minute at the busiest hour.
Explain in two sentences how think time should be used in a k6 script (a random sleep drawn from this distribution)
and when it must NOT be used (inside an arrival-rate breakpoint test that measures raw capacity).
```

**Good output:** runnable code, clear definitions, the think-time advice with the exception.
**Check before you trust it:** pick three sessions and walk them by hand; the journey and gaps must match.

### P3.5 Open or closed? Choose the executor from how traffic arrives
**When to use:** before writing the scenarios.
**Attach:** a description of who generates the load.

```text
Who creates load on our system: {{e.g. anonymous shoppers arriving from ads; 40 call-centre agents on fixed shifts;
a batch job that sends 200 messages every minute; partner servers polling every 30 seconds}}.

For each source of load: say whether it is an OPEN model (new arrivals do not wait for the system, so a slow system
does not reduce the arrival rate) or a CLOSED model (a fixed population that waits for each answer before the next),
and why; name the k6 executor (constant-arrival-rate, ramping-arrival-rate, constant-vus, ramping-vus,
per-vu-iterations, shared-iterations) and the options it needs; and describe what a closed-model test would hide if
the true traffic is open (the load backs off when the server slows down, so the test looks better than reality).
k6 version {{K6_VERSION}}: the externally-controlled executor does not exist, do not suggest it.
```

**Good output:** one row per source with model, executor, options, and the honest warning.
**Check before you trust it:** compare with the open vs closed explanation in the k6 docs. Arrival-rate rows mention
`preAllocatedVUs`.

### P3.6 How many VUs do I need? (Little's law, shown)
**When to use:** sizing `preAllocatedVUs` / `maxVUs`, or sanity-checking a "2,500 concurrent users" claim.
**Attach:** the target rate and a measured iteration duration.

```text
Target: {{RATE}} iterations per {{TIME_UNIT}} for the journey {{JOURNEY}}.
Measured iteration duration (from a smoke or average-load run, including think time): median {{MEDIAN_S}} s,
p95 {{P95_S}} s, from {{SOURCE, e.g. the iteration_duration line of run X}}.

Compute, showing every step with units in a Python snippet I can run: busy VUs = rate x median iteration duration
(Little's law); a preAllocatedVUs value with a stated margin and why; a maxVUs value based on the p95 duration;
and how the numbers change if the server becomes 2 times slower. Then say what `dropped_iterations` above zero would
mean in this test. Do not use any number I did not give you, except the margin, which you must label ASSUMPTION.
```

**Good output:** a snippet, the three numbers, the 2x-slower row, one sentence on dropped iterations.
**Check before you trust it:** run the snippet; then run the test and read `vus_max` and `dropped_iterations`.

### P3.7 Workload table to k6 scenarios
**When to use:** the workload table is agreed; now the script.
**Attach:** the table and the journey functions you already have.

```text
<workload_table>
{{THE AGREED TABLE: journey, rate per second, iteration time, think time distribution, data source}}
</workload_table>
<journey_functions>
{{THE NAMES OF THE EXPORTED FUNCTIONS IN YOUR SCRIPT, e.g. browse(), buy(), rate()}}
</journey_functions>

Write the k6 (v{{K6_VERSION}}) `options.scenarios` block for an average-load test of {{DURATION}} with a {{RAMP}}
ramp-up. One scenario per journey, `exec` set to the journey function, an arrival-rate executor when the row is a
rate, `timeUnit`, `preAllocatedVUs` and `maxVUs` computed as in Little's law (show the arithmetic in a comment),
and a `tags: { journey: '...' }` per scenario. Put a comment on every number naming the table row it came from.
Add thresholds: `dropped_iterations` count==0 per scenario and `http_req_failed` rate. Do not invent journeys,
rates or functions.
```

**Good output:** one scenario per row, a source comment on every number, arithmetic visible.
**Check before you trust it:** run it for a short time; the achieved iterations per second per scenario (summary,
`iterations` by scenario tag) must match the table within a few percent; `dropped_iterations` is 0.

### P3.8 Three models: expected, light and heavy
**When to use:** the expected mix is known, and you want to know how sensitive the result is to it.
**Attach:** the workload table and the cost of each journey (p95 or server CPU per request) if you have it.

```text
<expected_mix>{{THE WORKLOAD TABLE}}</expected_mix>
<cost_per_journey>{{p95 DURATION OR CPU PER JOURNEY FROM A RUN, OR "unknown"}}</cost_per_journey>

From the expected mix, derive two more mixes with the same total rate: LIGHT (more of the cheap journeys) and HEAVY
(more of the expensive journeys, for example more checkouts and searches during a sale). Explain which journeys are
expensive and cite the cost row that shows it; if cost is unknown, say so and propose the measurement that would tell
us. Keep shares summing to 100%. Present the three mixes side by side, and say which one the release decision should
be based on and why.
```

**Good output:** three columns that each sum to 100%, cost citations, a reasoned recommendation.
**Check before you trust it:** the expensive journeys are expensive in YOUR data, not in the model's general belief.

### P3.9 What can our logs not see?
**When to use:** before you trust a workload model built from one source.
**Attach:** where the logs are written and what sits in front of the app.

```text
Our request data comes from {{SOURCE, e.g. the app's access log}}. In front of the app there is {{CDN / load balancer /
WAF / API gateway / nothing}}. Log sampling: {{RATE OR "none"}}. Analytics tool: {{NAME OR "none"}}.

List every kind of traffic this source can NOT see or miscounts (cached responses, requests rejected before the app,
client retries, bots, health checks, background jobs, sampled-out requests, time zones). For each: which way it biases
the model (too low, too high, wrong mix), how big it could be (say "unknown" unless I gave you a number), and the
query or source that would measure it. Finish with the two gaps most worth closing first.
```

**Good output:** a bias table with directions and measurements, no invented sizes.
**Check before you trust it:** pick the top gap and measure it before the test.

---

Ideas credited (our wording throughout): "query, don't guess" and long-input handling follow Anthropic's prompting
guidance; usage modelling, sessions and the three models follow Microsoft patterns & practices, *Performance Testing
Guidance for Web Applications* (ch. 12); open vs closed models and VU sizing follow the k6 docs (scenarios,
arrival-rate executors, open and closed models); Little's law (Little, 1961) as explained in the course section on
workload modelling; percentile aggregation rules follow the Prometheus histogram docs; redaction before prompting
follows OWASP's LLM02 (sensitive information disclosure).
