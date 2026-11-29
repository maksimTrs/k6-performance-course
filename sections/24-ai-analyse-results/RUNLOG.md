# Section 24 run log

Build box, 2026-11-18, k6 v2.4.0, SlowShop on 8081, observability stack (Grafana 3000, Prometheus 9090, Loki
3100, Tempo 3200, Pyroscope 4040), mcp-grafana v2.3.0, Python 3.12. Output is trimmed, not edited.
**No model was called.** `AI_PROVIDER=fake` replays replies we wrote by hand from the real packs
(`ai/analysis/recorded/*.json`, each labelled in its `_note`). The `--live` path was run up to authentication.

## The two runs (`ai/analysis/runs/`)

```text
$ bash ai/analysis/run_test.sh baseline
run baseline: testid=s24-baseline-192208 exit=0
$ bash ai/analysis/run_test.sh candidate slow_supplier
run candidate: testid=s24-candidate-192234 exit=99
   ✓ checks..............................................: 100.00% ✓ 232      ✗ 0
   ✗ http_req_duration...................................: avg=651.12ms min=667.98µs med=2.32ms  p(90)=2.63s   p(95)=2.83s   p(99)=2.96s    max=3s       count=232
     ✓ { name:GET /api/products }........................: avg=2.36ms ... p(95)=3.29ms ... count=60
     ✗ { name:GET /api/products/{id}/recommendations }...: avg=2.51s    min=2.02s    med=2.45s   p(90)=2.95s   p(95)=2.96s   p(99)=2.99s    max=3s       count=60
$ curl -s localhost:8081/admin/faults      ->  "slow_supplier":false      (switched off again by the script)
```

Found on the way: defining `handleSummary` removes the normal end-of-test text (the script now returns
`stdout: textSummary(...)` as well); with `--new-machine-readable-summary` the `handleSummary` data has
`config.script` (the full script source) and, in our run, no threshold results, so the pack builder uses the
default summary format.

## 24.2 pack

```text
$ python3 sections/24-ai-analyse-results/final/02_build_results_pack.py ai/analysis/runs/baseline
ai/analysis/runs/baseline/pack.json: 3876 bytes (raw summary 9020 bytes, 42% of it)
metrics 16, thresholds 9 (0 failed), checks 6
$ python3 sections/24-ai-analyse-results/final/02_build_results_pack.py ai/analysis/runs/candidate
ai/analysis/runs/candidate/pack.json: 3917 bytes (raw summary 9000 bytes, 43% of it)
metrics 16, thresholds 9 (2 failed), checks 6
  FAILED http_req_duration  p(95)<500
  FAILED http_req_duration{name:GET /api/products/{id}/recommendations}  p(95)<500
```

## 24.1 evidence validator

```text
$ python3 sections/24-ai-analyse-results/final/01_evidence_validator.py
=== analysis_candidate  (HAND-WRITTEN for the course, not produced by a model. ...)
example reference: metrics/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95) = 2961.12  -> pack has 2961.12
accepted 6, rejected 0, verdict problems 0

=== analysis_hallucinated  (HAND-WRITTEN bad example for lesson 24.1, not produced by a model. ...)
accepted 1, rejected 4, verdict problems 1
  REJECTED  Database connection pool exhausted (no evidence)
            - no evidence cited
  REJECTED  Pool wait time is high (metric does not exist in the pack)
            - reference not in pack: metrics/hikaricp_connections_pending/max
  REJECTED  Order latency degraded (wrong value)
            - value mismatch at metrics/http_req_duration{name:POST /api/orders}/p(95): cited 1200, pack has 5.37
            - number 1200 in the claim is not a cited value
  REJECTED  Error rate increased (number never cited)
            - number 4.2 in the claim is not a cited value
  VERDICT   verdict is 'pass' but 2 threshold(s) failed
```

## 24.3 analysis

```text
$ python3 sections/24-ai-analyse-results/final/03_analyse_run.py ai/analysis/runs/candidate
provider: {'provider': 'fake', 'source': 'analysis_candidate.json', 'note': 'HAND-WRITTEN for the course, not produced by a model. ...'}
## Load test s24-candidate-192234
**Verdict: FAIL**
The run failed two latency thresholds. One endpoint, product recommendations, became slow for almost every call; ...
- **[critical] Recommendations endpoint is far over its latency budget**: GET /api/products/{id}/recommendations has a p95 of 2961.12 ms against a budget of 500 ms, and its median is 2451.35 ms, ...
  - `metrics/http_req_duration{name:GET /api/products/{id}/recommendations}/p(95)` = `2961.12`
  ...
exit 0

$ ~/k6c/a10/venv/bin/python sections/24-ai-analyse-results/final/03_analyse_run.py ai/analysis/runs/candidate --live     (anthropic 2.10.0, no key on the box)
No Anthropic credentials found ("Could not resolve authentication method. Expected one of api_key, auth_token, or credentials to be set. ..."). Set ANTHROPIC_API_KEY in your shell, or run offline with AI_PROVIDER=fake.
exit 1
```

## 24.4 comparison

```text
$ python3 sections/24-ai-analyse-results/final/04_compare_runs.py ai/analysis/runs/baseline ai/analysis/runs/candidate
metric                                                         stat        base      cand   change  verdict
http_req_duration                                              med         2.91      2.33   -19.9%  same
http_req_duration                                              p(95)      40.03   2832.98  6977.1%  regression
http_req_duration{name:GET /api/products/{id}/recommendations} med        13.68   2451.35 17819.2%  regression
http_req_duration{name:GET /api/products/{id}/recommendations} p(95)      55.72   2961.12  5214.3%  regression
http_req_duration{name:GET /api/products/{id}}                 med         1.17      1.08    -7.7%  same
http_req_duration{name:GET /api/products/{id}}                 p(95)       1.96      1.72   -12.2%  same
http_req_duration{name:GET /api/products}                      med          2.8      2.29   -18.2%  same
http_req_duration{name:GET /api/products}                      p(95)       4.28      3.29   -23.1%  same
http_req_duration{name:POST /api/auth/login}                   med         6.38      5.64   -11.6%  too_few_samples
...
http_req_failed                                                rate           0         0     0.0%  same
http_reqs                                                      rate     21.0851    8.2721   -60.8%  regression

not comparable because: ['fault slow_supplier: baseline False, candidate True']
... (checked explanation, 5 findings accepted, 0 rejected)
exit 1   (1 = regression found, 2 = the explanation failed the evidence check, 0 = no change)
```

## 24.5 Grafana MCP server

```text
$ ./mcp-grafana --version
2.3.0
$ MCP_GRAFANA_BIN=~/k6c/a10/bin/mcp-grafana python3 ai/mcp/mcp_client.py --server grafana list
== tools (80)   == prompts (0)   == resources (6)   == resource templates (2)
$ ... call list_datasources
{"datasources":[{"id":2,"uid":"loki","name":"Loki","type":"loki"},{"id":1,"uid":"prometheus","name":"Prometheus","type":"prometheus","isDefault":true},{"id":4,"uid":"pyroscope","name":"Pyroscope","type":"grafana-pyroscope-datasource"},{"id":3,"uid":"tempo","name":"Tempo","type":"tempo"}],"total":4,"hasMore":false}

$ python3 sections/24-ai-analyse-results/final/05_grafana_mcp_queries.py ai/analysis/runs/candidate
80 tools; the ones this lesson uses: ['get_tempo_trace', 'get_tempo_traceql_docs', 'list_datasources', 'query_loki_logs', 'query_loki_patterns', 'query_loki_stats', 'query_prometheus', 'query_prometheus_histogram', 'query_pyroscope', 'query_tempo_metrics', 'search_tempo_traces']
datasources: {'loki': 'loki', 'prometheus': 'prometheus', 'grafana-pyroscope-datasource': 'pyroscope', 'tempo': 'tempo'}

Prometheus, k6 p95 by endpoint (ms):
     4754.8  GET /api/products/{id}/recommendations
       51.2  POST /api/orders
        9.8  POST /api/auth/login
        4.8  GET /api/products/{id}
        4.8  POST /api/cart/items
        4.7  GET /api/products

Prometheus, SlowShop outbound calls p95 (s):
      2.293  -> supplier

Loki, warn/error lines from slowshop between 2026-11-18T19:22:34Z and 2026-11-18T19:23:02Z:
  Supplier call failed for product 7273: I/O error on GET request for "http://supplier:8082/supplier/recommendations/7273": Read timed out
  ...
Tempo, traces over 2 s:
    2464 ms  GET /api/products/{id}/recommendations  trace 1e22be36339d7cedcc1b13a943e353c
    2636 ms  GET /api/products/{id}/recommendations  trace 78a7cedd16d62c32bda15e9f5fdc884
    2252 ms  GET /api/products/{id}/recommendations  trace 79e1e4ecddbe5a831b6ca953d65b5e9
```

Also called and answered: `list_prometheus_metric_names`, `list_loki_label_values`, `get_tempo_trace`,
`list_pyroscope_profile_types`, `list_pyroscope_label_values` (values: pyroscope, slowshop, supplier).
`user_info` returned `GET /api/user: HTTP 401` (anonymous Grafana). A native-histogram form of the k6 query
returned no data; the classic `_bucket` form works. Note the Prometheus p95 for recommendations (4754.8 ms,
interpolated between histogram buckets) is not the k6 summary's p95 (2961.12 ms, exact).

## 24.6 root cause replay

```text
$ python3 sections/24-ai-analyse-results/final/06_root_cause_replay.py ai/analysis/runs/candidate
Symptom: GET /api/products/{id}/recommendations p95 is about 3 s; other endpoints are fast.

H1 pool exhaustion: max pending connections = 0.0  -> REJECTED (E1)
H2 whole app slow: 1 of 7 routes over 1 s: ['/api/products/{id}/recommendations']  -> REJECTED (E2)
H3 slow downstream: outbound p95 = [('supplier', 2.29)] s (E3)
   trace 1e22be36339d7cedcc1b13a943e353c took 2464 ms; mentions the supplier host: True (E5)
   log: ['Supplier call failed for product 7273: I/O error on GET request for "http://supplier:8082/supplier/recommendations/7273"'] (E6)
H3 slow downstream  -> CONFIRMED

saved ai/analysis/runs/candidate/investigation.json with 6 tool calls
exit 0
```

## 24.8 PR comment, 24.9 report, 24.10 limits

```text
$ python3 sections/24-ai-analyse-results/final/08_post_pr_comment.py ai/analysis/runs/candidate --dry-run
<!-- k6-ai-summary -->
### Load test `s24-candidate-192234`: FAILED
7 of 9 thresholds passed. Commit `unversioned`, k6 v2.4.0.
- :x: `http_req_duration` `p(95)<500`
- :x: `http_req_duration{name:GET /api/products/{id}/recommendations}` `p(95)<500`
| Metric | Stat | Baseline | This run | Change | |
| `http_reqs` | rate | 21.0851 | 8.2721 | -60.8% | regression |
<details><summary>AI summary (checked against the data, may still be wrong about causes)</summary>
...
$ python3 -c "import yaml; yaml.safe_load(open('sections/24-ai-analyse-results/final/08_ai_pr_comment.yml'))"   -> parses
```

The workflow YAML was parsed, not executed: there is no GitHub repository behind this build. The posting branch
of `08_post_pr_comment.py` (GitHub API) was not run.

```text
$ python3 sections/24-ai-analyse-results/final/09_draft_report.py ai/analysis/runs/candidate
# DRAFT: Product recommendations became very slow in this test; the rest of the shop was unaffected
_Test s24-candidate-192234 compared with s24-baseline-192208. Drafted by a recorded reply (offline mode, hand-written for the course)._
## What we tested ... ## What we found ... ## Risk to users ... ## Recommendation ... ## Open questions
Reviewed and signed off by: ____________________  Date: __________
exit 0

$ python3 sections/24-ai-analyse-results/final/10_redact_and_estimate.py ai/analysis/runs/candidate/pack.json
ai/analysis/runs/candidate/pack.json: 3917 characters
  nothing to redact
estimate: 1579 input tokens + 1500 output tokens = $0.0363 per analysis
          one analysis per pull request, 200 pull requests a month: $7.26
raw summary would be 2250 tokens; the pack is 979
$ python3 sections/24-ai-analyse-results/final/10_redact_and_estimate.py ai/samples/quickpizza-session.har
ai/samples/quickpizza-session.har: 23228 characters
  redacted   3 x bearer or token header
  redacted   2 x password field
estimate: 6400 input tokens + 1500 output tokens = $0.0556 per analysis
```

## Full verification run (both sections)

`MCP_GRAFANA_BIN=~/k6c/a10/bin/mcp-grafana GRAFANA_URL=http://localhost:3000 bash ai/verify_sections_23_24.sh`

```text
ok        want=0   got=0   23.3 mcp tools tour
ok        want=0   got=0   23.4 prompt to script
ok        want=0   got=0   23.5 openapi suite
ok        want=0   got=0   23.5 openapi suite (slowshop)
ok        want=0   got=0   23.5 generated client demo
ok        want=0   got=0   23.6 har to k6
ok        want=0   got=0   23.6 postman to k6
ok        want=0   got=0   23.7 playwright to k6 browser
ok        want=0   got=0   m1 flawed (rate not held)
ok        want=0   got=0   m1 fixed
ok        want=0   got=0   m2 flawed (no think time)
ok        want=0   got=0   m2 fixed
ok        want=99  got=99  m3 flawed (7 of 8 rejected)
ok        want=0   got=0   m3 fixed
ok        want=0   got=0   m4 flawed (secret in log)
ok        want=0   got=0   m4 fixed
ok        want=99  got=99  m4 fixed, no secret source
ok        want=99  got=99  m5 flawed (401 and 404)
ok        want=0   got=0   m5 fixed
ok        want=0   got=0   m6 flawed (all checks fail)
ok        want=99  got=99  m6 fixed, no token
ok        want=0   got=0   m6 fixed, with token
ok        want=0   got=0   m7 flawed (TypeError, exit 0)
ok        want=0   got=0   m7 fixed
ok        want=0   got=0   m8 flawed (22 metric names)
ok        want=0   got=0   m8 fixed
ok        want=0   got=0   23 assignment input
ok        want=0   got=0   23 assignment solution
ok        want=0   got=0   24.1 evidence validator
ok        want=0   got=0   24.2 pack (baseline)
ok        want=0   got=0   24.2 pack (candidate)
ok        want=0   got=0   24.3 analyse (fake)
ok        want=1   got=1   24.4 compare (regression=1)
ok        want=0   got=0   24.5 grafana mcp queries
ok        want=0   got=0   24.6 root cause replay
ok        want=0   got=0   24.8 pr comment (dry run)
ok        want=0   got=0   24.9 stakeholder report
ok        want=0   got=0   24.10 redact and estimate
ok        want=0   got=0   24 assignment checker
mismatches: 0
```

## 2026-11-18, lane 1 authoring (Mac, offline)

Comment-only edits for recording: lesson numbers removed from the file headers and cross-references
("lesson 24.3" -> "the first analysis", etc.), `start/` regenerated with `tools/make_starter.py`. The
`claude mcp add` line in `05_grafana_mcp.install.md` now uses the documented order
(`--env ... --transport stdio grafana -- <command>`, code.claude.com/docs/en/mcp). Re-run offline on the Mac
(Python 3.13, `AI_PROVIDER=fake`, a scratch copy of `ai/` + this folder): 01, 02 (both runs), 03, 04, 08 --dry-run,
09, 10 (pack and HAR) print exactly the output above; 04 exits 1. One line the log above did not show:

```text
$ python3 sections/24-ai-analyse-results/final/10_redact_and_estimate.py ai/samples/quickpizza-session.har
          one analysis per pull request, 200 pull requests a month: $11.12
wrote ai/samples/quickpizza-session.redacted.har
```
