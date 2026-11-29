# Root-cause hypotheses from traces and profiles, then verifying them

Two files: this one (the prompt for Claude Code and the tool calls we expect), and `06_root_cause_replay.py`,
which makes those same calls without a model so the workflow is proven on real data. On the build box the
replay rejected two hypotheses and confirmed the third for run `s24-candidate-192234`.

## The evidence rule, applied to causes
A cause is a claim about the server. The k6 pack has no server data, so a cause needs a different citation:
a query and its result, a trace id, or a log line with a timestamp. A model will offer a cause from the
symptom alone if you let it. The prompt below does not let it.

## The prompt (Claude Code, with the `grafana` MCP server connected read-only)

```text
Investigate one load test run. Facts are in ai/analysis/runs/candidate/pack.json (results) and
metadata.json (testid, started_at, ended_at). Use only the grafana MCP tools to look at the system.

Method. Follow it in this order and show each step:
1. Symptom: state it from the pack with the metric references. Do not explain it yet.
2. Hypotheses: list three different possible causes BEFORE running any query. For each one write the single
   observation that would prove it WRONG, and the query that would show that observation.
3. Test: run the queries. Always pass the run's time window. Call list_datasources first; never guess a UID.
   After each query write: hypothesis, tool, query, what came back (one line), CONFIRMED or REJECTED.
4. Confirm the surviving hypothesis with a second, independent kind of data (a metric plus a trace, or a
   trace plus a log line). One source is a hint, two are evidence.
5. Conclusion: the cause, the evidence list (tool + query + trace id or log line), what you ruled out, and
   what you could NOT check. Do not propose a fix as a fact; list options and say a person must choose.

Limits: read-only tools only. At most 10 tool calls. Log queries need a time range and limit <= 20.
If two hypotheses survive, say so. "I could not determine the cause" is an acceptable answer.
```

## Expected tool calls (what a good run looks like)

| # | Hypothesis | Tool | Query (window = the run) | Result on our run | Decision |
|---|---|---|---|---|---|
| 0 | | `list_datasources` | | prometheus, loki, tempo, pyroscope | |
| 1 | H1 connection pool exhausted | `query_prometheus` | `max(max_over_time(hikaricp_connections_pending{service_name="slowshop"}[2m]))` | 0 | REJECTED |
| 2 | H2 whole application slow | `query_prometheus` | `histogram_quantile(0.95, sum by (le, http_route) (rate(http_server_request_duration_seconds_bucket{service_name="slowshop",http_route=~"/api/.*"}[1m])))` | 1 of 7 routes over 1 s | REJECTED |
| 3 | H3 slow downstream call | `query_prometheus` | `histogram_quantile(0.95, sum by (le, server_address) (rate(http_client_request_duration_seconds_bucket{service_name="slowshop"}[1m])))` | supplier: 2.29 s | supports H3 |
| 4 | H3 | `search_tempo_traces` | `{ resource.service.name = "slowshop" && name =~ ".*recommendations.*" && duration > 2s }` | trace `1e22be36339d7cedcc1b13a943e353c`, 2464 ms | |
| 5 | H3 | `get_tempo_trace` | that trace id | time is in the HTTP client span to the supplier host | CONFIRMED |
| 6 | H3, second source | `query_loki_logs` | `{service_name="slowshop"} \|= "upplier"` | `Supplier call failed ... Read timed out` | CONFIRMED |

Profiles: `list_pyroscope_profile_types` and `query_pyroscope` (`data_source_uid: pyroscope`,
`matchers: {service_name="slowshop"}`) are the tools for a CPU or lock hypothesis. In this case the time is
spent waiting on the network, so a CPU profile shows nothing unusual; that absence is itself the answer to
"is it CPU?". Use them on the `thread_starve` and `lock_contention` faults from Section 16.

## What to check in the assistant's answer
- Hypotheses were written before the first query (scroll up and look).
- Each rejection names the number that rejected it.
- The confirmed cause has two kinds of data and a trace id you can paste into Grafana.
- A number from Prometheus is not mixed with a number from the k6 summary without saying which is which.
  On our run k6 reports a p95 of 2961 ms for the endpoint; Prometheus computes 4755 ms from histogram
  buckets for the same requests. Both are "p95". The summary is exact, the histogram is an estimate
  between two bucket edges.
- It did not turn the cause into a fix on its own authority.

## What stays human
The queries show WHERE the time goes. Whether the right response is a timeout with a fallback, a cache, a
bulkhead or a conversation with the supplier's owner is a design decision with costs the model cannot see.
