# 6. Prompts for analysing results and spotting regressions

Lesson 28.6. Research and sources: `recordings/research/28.6.md`. Worked examples with real runs: section 25
(`ai/analysis/runs/baseline` and `candidate`, the evidence validator, the comparison script).

What to attach: the k6 end-of-test summary as JSON (`k6 run --summary-export=summary.json`, or `handleSummary`), or
better the small results pack the course builds from it (`sections/24-ai-analyse-results/final/02_build_results_pack.py`):
the metrics, every threshold with its result, the checks, and the run's metadata (script, version, environment, fault
switches, exit code). Do NOT paste a `handleSummary` object made with `--new-machine-readable-summary` as is: it
contains the full script source (and any secret in it). Rules for this chapter: **the script computes, the model
explains**; **every number is cited**; **two single runs are two samples, not a trend.**

---

### P6.1 Plain-language summary of one run, with citations
**When to use:** right after a run, for yourself or the team chat.
**Attach:** the summary JSON or the pack.

```text
<results path="{{PATH}}">
{{PASTE summary.json OR pack.json}}
</results>

Summarise this k6 run for an engineer in at most 8 bullet points. Start with the verdict exactly as the thresholds
give it (list every failed threshold with its value and limit); then what the load actually was (iterations, request
rate, VUs, dropped iterations); then the slowest routes by p95 and how they compare with the median; then errors and
failed checks. After every number, cite its JSON path in square brackets, e.g. [metrics.http_req_failed.rate].
Rules: no number that is not in <results>; never average percentiles; if the results cannot tell (for example why a
route is slow), say "cannot tell from the results" and name the data that would tell (server metrics, traces, logs).
```

**Good output:** short bullets, every number followed by a path, a verdict that matches the thresholds.
**Check before you trust it:** open three cited paths and compare values. If the course's validator is available, run
`sections/24-ai-analyse-results/final/01_evidence_validator.py` on the answer.

### P6.2 Did we deliver the load we asked for?
**When to use:** before reading any latency number. A closed-model test that slowed down sent less load than planned.
**Attach:** the results and the scenario options.

```text
<options>{{PASTE options / scenarios}}</options>
<results>{{PASTE summary.json OR pack.json}}</results>

Before looking at response times, answer: what load did the script ask for (per scenario), and what load did it
deliver? Use iterations and their rate, http_reqs rate, vus and vus_max, and dropped_iterations. For a VU executor,
explain whether slower responses reduced the request rate (closed model). For an arrival-rate executor, say whether
iterations were dropped and what that means. Verdict: LOAD AS PLANNED / LOAD LOWER THAN PLANNED / CANNOT TELL, with the
numbers and their paths. Do not discuss latency.
```

**Good output:** planned vs delivered per scenario, a clear verdict, cited numbers.
**Check before you trust it:** compute delivered rate = iterations / duration yourself for one scenario.

### P6.3 Is this comparison even valid?
**When to use:** before comparing a baseline run with a candidate run.
**Attach:** both runs' metadata (not the metrics).

```text
<baseline_meta>{{PASTE metadata: script path and hash or git sha, k6 version, target, environment, fault/feature
flags, options/scenarios, load generator CPU, start time, exit code}}</baseline_meta>
<candidate_meta>{{SAME FIELDS FOR THE CANDIDATE}}</candidate_meta>

Do not compare any metric yet. List every field that differs between the two runs and say whether the difference makes
a comparison of response times invalid, risky, or harmless, and why. Answer COMPARABLE: yes / no / only for {{these
routes}}. If a field is missing in one run, treat it as a difference. Also list fields a good comparison needs that are
missing from BOTH files.
```

**Good output:** a difference list and a clear yes/no. Different scripts or environments mean "no".
**Check before you trust it:** diff the two metadata files yourself (`diff <(jq -S . a.json) <(jq -S . b.json)`).

### P6.4 Explain the comparison table (do not recompute it)
**When to use:** a script already computed baseline vs candidate (the course's `04_compare_runs.py`, your CI job).
**Attach:** the computed comparison table.

```text
<comparison>
{{PASTE THE TABLE THE SCRIPT PRODUCED: metric, route, baseline, candidate, change %, verdict, sample counts}}
</comparison>

The numbers in this table were computed by a script and are correct; do not recompute or round them. Write a short
explanation for the team: which rows are real regressions (big change AND enough samples), which are improvements,
which must be ignored and why (too few samples, not comparable). Rank regressions by impact on users, quoting each row
exactly. Point out any case where the overall number looks fine but one route got much worse. End with what to look at
next, as questions, not causes.
```

**Good output:** quoted rows, a ranking, the "overall hides a route" warning when it applies, questions not causes.
**Check before you trust it:** every quoted row exists in the table unchanged.

### P6.5 Tail or everything? Read the percentiles
**When to use:** you see a p95 or p99 change and want to know what kind of slowness it is.
**Attach:** per-route med / p90 / p95 / p99 / max for both runs.

```text
<baseline>{{per route: med, p90, p95, p99, max, count}}</baseline>
<candidate>{{same}}</candidate>

For each route: is the change uniform (the median moved too), tail-only (median steady, p95/p99 up), or none? What
share of requests the tail represents in words ("1 in 20 requests" for p95). Name the statistic of every number you
use. If routes disagree, do not give one overall verdict. Say which pattern usually points to a slow dependency or a
queue (tail-only) and which to general slowness (uniform), as hypotheses to check, not conclusions.
```

**Good output:** one line per route with its pattern, honest "hypothesis" wording.
**Check before you trust it:** look at two routes yourself; the median/p95 pattern must match what the model said.

### P6.6 Threshold sanity audit
**When to use:** a run "passed" and you want to be sure the pass means something.
**Attach:** the results including thresholds and every metric's sample count.

```text
<results>{{PASTE summary.json OR pack.json}}</results>

Find: thresholds on metrics or sub-metrics with zero samples (they pass with no data); checks that failed while no
threshold depends on them; a verdict in any text that contradicts the threshold results; percentile thresholds on
routes with very few requests (say how many); arrival-rate scenarios without a dropped_iterations threshold.
Output: problem | metric or threshold | evidence (path and value) | fix.
```

**Good output:** a short table; often it finds a zero-sample threshold.
**Check before you trust it:** search the summary for the sub-metric; a missing or zero `count` confirms it.

### P6.7 Trend over many runs
**When to use:** you have a history (CI runs, nightly runs) and want to know if things are drifting.
**Attach:** a CSV with one row per run.

```text
<runs_csv>
run_id,date,script_version,k6_version,route,p50_ms,p95_ms,p99_ms,error_rate,iterations
{{PASTE ROWS}}
</runs_csv>

Split the history into eras where script_version or k6_version changes (never compare across eras). Per era and route:
direction of p95 (rising / falling / flat), how noisy it is (the spread between runs), and headroom to the threshold
{{LIMIT}}. Flag a change only if it persists over at least {{N, e.g. 3}} consecutive runs. Write the code (Python,
pandas allowed) that computes these numbers and give me the code, then describe the results only after I paste the
output back. Fewer than 3 runs in an era: "not enough runs".
```

**Good output:** code first; after you paste its output, a description of eras, drift and headroom.
**Check before you trust it:** plot one route yourself; the "persisting change" must be visible.

### P6.8 A statistics plan, not statistics
**When to use:** you need to say "the candidate is slower" with some confidence.
**Attach:** how many runs of each you have, and the per-run numbers.

```text
I have {{N}} baseline runs and {{M}} candidate runs of the same script. Per run I have p95 per route ({{PASTE OR
DESCRIBE}}).
Propose how to decide whether the candidate is slower: treat each RUN as one sample (requests inside one run are not
independent: warm-up, garbage collection and queues tie them together); compare the per-run p95 values with a
rank-based test (Mann-Whitney U) and give a bootstrap confidence interval for the difference in medians of the per-run
p95; state the smallest difference worth acting on before looking ({{e.g. 10%}}). Write the Python code (numpy, scipy)
that does it; I will run it. Do not report a p-value or an interval you did not compute from data I gave you. If N or M
is below 5, say how many more runs we need and why.
```

**Good output:** code, a pre-stated decision rule, an honest "need more runs" when that is the case.
**Check before you trust it:** run the code; then ask a colleague to read the decision rule before seeing the result.

### P6.9 The second pass: find your own unsupported claims
**When to use:** after P6.1, P6.4 or any analysis, before it is shared. Best in a new chat.
**Attach:** the analysis and the same results.

```text
<results>{{THE SAME RESULTS}}</results>
<analysis>{{THE ANALYSIS TEXT}}</analysis>

List every number in <analysis> and the path in <results> where it appears exactly; mark "NOT FOUND" when it does not.
Then list every sentence that states a cause, and the evidence in <results> for it; mark "NO EVIDENCE" when there is
none (a results file alone almost never shows a cause). Do not rewrite anything.
```

**Good output:** a mostly-found list; a cause sentence marked NO EVIDENCE is normal and should be removed or reworded.
**Check before you trust it:** delete or fix every NOT FOUND and NO EVIDENCE line before you share the analysis.

---

Ideas credited (our wording throughout): the evidence rule, the results pack and the comparison gate are the course's
own (section 25); "run as the unit" and effect sizes with intervals follow Kalibera and Jones on rigorous benchmarking;
history-based detection and the warning about fixed percentage gates follow MongoDB's change-point detection work (Daly
et al.); the eras-and-headroom idea follows Grafana's `k6-trend-analysis` skill (AGPL-3.0; idea credited); the second
pass follows Anthropic's guidance on reducing hallucinations.
