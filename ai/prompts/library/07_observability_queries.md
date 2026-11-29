# 7. Prompts for observability: PromQL, LogQL, TraceQL and flame graphs

Lesson 28.7. Research and sources: `recordings/research/28.7.md`. Worked examples: section 16 (server side) and
section 25 (Grafana MCP server).

The one rule of this chapter: **discover, then query.** Real metric and label names are rarely the textbook ones. In
the course stack, k6's request duration is `k6_http_req_duration_milliseconds_bucket` (milliseconds, not seconds), the
app's is `http_server_request_duration_seconds_bucket` with labels `http_route` and `service_name`, and outbound calls
carry `server_address`. A model that has not looked will write `http_request_duration_seconds_bucket{job="app"}` and get
an empty result, then call it "healthy". With the Grafana MCP server (`mcp-grafana --disable-write`), the prompts ask the
assistant to list names first; in a chat, you paste the names.

Also: **always the test's time window**, and **an empty result is not "zero"**.

---

### P7.1 Grounded PromQL from a question
**When to use:** you need a Prometheus query for a performance question.
**Attach:** the metric names and labels (from the MCP tools, or from Grafana's metrics browser), the time window.

```text
Question: {{e.g. p95 server-side duration per route of service slowshop during the test}}.
Datasource: Prometheus, uid {{PROMETHEUS_UID}}. Time window: {{START}} to {{END}} (UTC).
{{IF IN CLAUDE CODE WITH mcp-grafana: First call list_prometheus_metric_names (filter with a regex like ".*duration.*")
and list_prometheus_label_names / list_prometheus_label_values for the metric you pick. Show me what you found.}}
{{IF IN A CHAT: Metric names and labels available: PASTE}}

Write the PromQL. Rules: use only metric and label names that were listed; say the metric type (counter, gauge,
histogram) and the unit of the result; rate() only on counters and histogram buckets, with a range of at least four
scrape intervals; for a percentile from classic buckets use histogram_quantile(0.95, sum by (le, {{GROUP_LABEL}})
(rate(..._bucket[...]))); never average percentiles. Explain each function in one line. If the metric you need does not
exist, answer "missing metric" and say what would have to be instrumented. Then run it over the window (or tell me to)
and show the result with its unit.
```

**Good output:** names discovered first, one query, a line per function, a result with a unit.
**Check before you trust it:** every name in the query is in the discovery list; the result is not empty; one value
checked against the k6 summary for the same route (expect a bucket-sized difference, see P7.4). Server-side metrics count
every request in the window, not only your test's: in the course test the server histogram said 2.27 s for `/api/orders`
while k6 measured 5.37 ms, because other load hit the shared app at the same time (RUNLOG T13). Rerun with another range
(`[1m]` vs `[40s]`) and see how much the estimate moves.

### P7.2 Explain this query
**When to use:** a dashboard panel or an alert you did not write.
**Attach:** the query (in Claude Code with mcp-grafana: `get_dashboard_panel_queries` for the dashboard uid).

```text
<query language="{{PromQL | LogQL | TraceQL}}">
{{PASTE THE QUERY}}
</query>

Explain in plain words: what it measures; the unit of the result; what one point on the graph means; what an empty
result would mean (no data, or zero?); and one way this query could mislead a performance engineer (for example a
range too short for the scrape interval, averaging percentiles, a missing filter for the test run, a label with too
many values). Do not rewrite it unless I ask.
```

**Good output:** five short answers, the last one specific to this query.
**Check before you trust it:** run the query; the unit and shape should match the explanation.

### P7.3 Lint a PromQL query
**When to use:** before a query goes into a dashboard, an alert or a CI gate.
**Attach:** the query and the types of the metrics it uses.

```text
<query>{{PASTE}}</query>
<metric_types>{{e.g. k6_http_req_duration_milliseconds_bucket: histogram (classic buckets, unit ms);
k6_vus: gauge; k6_http_reqs_total: counter}}</metric_types>

Check for: rate/increase on a gauge; sum before rate; histogram_quantile without `le` in the `by` clause (classic
buckets) or with it (native histograms); percentiles averaged or summed; a range shorter than four scrape intervals;
units mixed (ms vs seconds); a label in `by` that can have unbounded values (URLs with ids, user ids); no filter for the
test run (for example testid) when several runs share the store. Output: problem | the part of the query | fix. Then
the corrected query.
```

**Good output:** a short problem table and a corrected query.
**Check before you trust it:** run old and new over the same window; explain any difference.

### P7.4 Why do k6 and Prometheus disagree on p95?
**When to use:** the k6 summary says one p95, the dashboard another.
**Attach:** both numbers and the bucket boundaries.

```text
For route {{ROUTE}} in run {{RUN}}: k6 end-of-test summary p95 = {{X}} ms. Prometheus histogram_quantile(0.95, ...) over
the same window = {{Y}} ms. Bucket boundaries of the histogram: {{LIST, from the le label values}}.

Explain the difference using the bucket boundaries: which bucket the 95th percentile falls in, and how linear
interpolation inside that bucket produces {{Y}}. Say which number belongs in a report and why (k6's is computed from
every sample; Prometheus's is an estimate bounded by the bucket). Suggest how to make the estimate closer (bucket
boundaries near the threshold, or native histograms). Show the arithmetic.
```

**Good output:** the bucket that holds p95, the interpolation arithmetic, a recommendation.
**Check before you trust it:** the two boundaries named must exist in the `le` list.

### P7.5 LogQL, cheapest first
**When to use:** you need the log lines (or a count of them) behind a symptom.
**Attach:** label names and values (from `list_loki_label_names` / `list_loki_label_values`, or Grafana Explore),
the window, and what you are looking for.

```text
Find in Loki (uid {{LOKI_UID}}) the log lines of {{SERVICE}} that explain {{SYMPTOM, e.g. timeouts calling the supplier}}
between {{START}} and {{END}}.
{{IF IN CLAUDE CODE: list the Loki labels and the values of service_name first.}}
Rules: the stream selector uses only labels that exist; put line filters (|= or |~) before any parser; first write a
count_over_time query with sum by a useful label to see how many lines match per minute; only then a query that
returns at most {{LIMIT, e.g. 20}} lines. Always pass the window. Quote returned lines exactly, with their timestamps;
never paraphrase a log line as if it were a quote.
```

**Good output:** a count query, its result, then a few exact lines with timestamps.
**Check before you trust it:** open the same query in Grafana Explore for the window; the count and two lines match.

### P7.6 TraceQL from a symptom
**When to use:** a route is slow and you want example traces and the slow span inside them.
**Attach:** the service and route names (from `search_tempo_traces` results or Tempo's tag values), the window.

```text
Service {{SERVICE}}, route {{ROUTE}}, slow means over {{THRESHOLD}} ms, window {{START}} to {{END}}.

Write two TraceQL queries for Tempo (uid {{TEMPO_UID}}): (1) traces that contain a server span for that route slower
than the threshold; (2) using the structural operator >>, the child spans under that route that are themselves slow,
so we see where the time goes. Say for each whether `duration` refers to a span or to the whole trace. Run them over the
window (or tell me to) and return at most 3 trace ids with their durations. Do not state a cause; say which span was the
longest and what attributes name it (for example server.address for an outbound call).
```

**Good output:** two queries, up to three trace ids, the longest span named with its attributes.
**Check before you trust it:** open one trace id in Grafana yourself; the longest span must be the one named.

### P7.7 Read one trace
**When to use:** you have a trace (JSON from `get_tempo_trace`, or exported from Grafana) and want the critical path.
**Attach:** the trace JSON.

```text
<trace id="{{TRACE_ID}}">
{{PASTE THE TRACE JSON}}
</trace>

Find the critical path: starting from the root span, the chain of child spans that accounts for most of the root's
duration. Output a table: span name | span id | service | duration ms | share of root duration | key attributes
(http.route, server.address, db.system, status). Then one sentence: where most of the time went. Cite span ids. If spans
are missing (broken parent ids), say so.
```

**Good output:** a short chain with shares adding up to roughly the root duration.
**Check before you trust it:** compare the top span's duration with the trace view in Grafana.

### P7.8 Read a flame graph (top table)
**When to use:** a Pyroscope profile of the slow window.
**Attach:** the top functions table (self and total) for one profile type, service and window.

```text
Profile type: {{process_cpu / alloc / ...}}. Service {{SERVICE}}, window {{START}} to {{END}}.
Total samples or CPU seconds in the window: {{TOTAL}}.
<top_table>
{{function | self | total, top 20 rows}}
</top_table>

Which functions burn most CPU themselves (high self)? Which only call others (high total, low self)? Is the total CPU
high or low for the request rate we had ({{RPS}})? Remember a flame graph is not a timeline (width = share of samples)
and a CPU profile does not show time spent waiting on the network, locks or a slow dependency: if CPU is low while the
service is slow, say "the slowness is probably waiting, not computing" and what would show the wait (traces, off-CPU or
wall-clock profiles).
```

**Good output:** two short lists and a clear answer to "does CPU explain the latency?".
**Check before you trust it:** confirm the profile type and service label; look at the flame graph for the top frame.

### P7.9 Agent safety block for observability tools
**When to use:** paste at the start of any Claude Code session that has the Grafana MCP server.

```text
Rules for using the Grafana tools in this session: read-only (the server runs with --disable-write; never try a tool
that creates or changes anything); every query passes the time window {{START}} to {{END}}; at most {{N, e.g. 12}} tool
calls before you report back to me; Loki queries return at most 50 lines; discover names (metrics, labels, services)
before querying; an empty result is reported as "no data", never as zero or healthy; every finding comes with the exact
query and window so I can rerun it in Grafana Explore.
```

**Good output:** the assistant follows the limits; findings arrive with their queries.
**Check before you trust it:** expand the tool calls (ctrl+o in Claude Code) and confirm each one carried the window.

---

Ideas credited (our wording throughout): discovery first follows Grafana's MCP and Grafana Assistant querying guides
and mcp-grafana's tool set (Apache-2.0); PromQL rules follow the Prometheus docs on functions, histograms and naming;
LogQL ordering follows the Loki best-practices docs; TraceQL structural queries follow the Tempo docs; flame graph
reading and the off-CPU caveat follow Brendan Gregg's flame graph pages and Pyroscope's self-vs-total docs; the bucket
gap is measured in this course (RUNLOGs of sections 15 and 25).
