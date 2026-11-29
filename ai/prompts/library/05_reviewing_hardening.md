# 5. Prompts for reviewing and hardening k6 scripts

Lesson 28.5. Research and sources: `recordings/research/28.5.md`. The checklist behind these prompts is the course's
eight mistakes (`sections/23-ai-write-tests/final/10_review_checklist.md`): six of the eight flawed scripts exit 0.

The one rule of this chapter: **no symptom, no finding.** A review prompt must say, for every problem, how a run
would show it (a THRESHOLDS line, an exit code, a `level=error` line, a series count). And hardening must not quietly
change what the test measures: changes that alter behaviour are listed separately and need your approval.

---

### P5.1 The eight-mistake review, evidence first
**When to use:** on every script an assistant wrote, and every script in a pull request.
**Attach:** the script and the requirement sentence it is meant to test.

```text
<requirement>{{THE SENTENCE THE TEST MUST PROVE, e.g. 20 ratings per second for 5 minutes, p95 < 300 ms}}</requirement>
<script path="{{PATH}}">
{{PASTE THE SCRIPT, OR LET CLAUDE CODE READ THE PATH}}
</script>

Review this k6 script in this order and nothing else: 1 target host (is it one we own: {{ALLOWED_HOSTS}}?);
2 shape (does the executor match the unit in the requirement: users = VU executor, a rate = arrival-rate with
preAllocatedVUs); 3 realism (think time, unique data per iteration, login once per VU); 4 dynamic values (literal
tokens, ids in paths or bodies); 5 pass/fail (thresholds on checks, failed requests and a percentile; would the run
fail if it sent nothing at all?); 6 names (one name tag per route; do threshold selectors match a tag that is set?);
7 APIs (anything not in k6 {{K6_VERSION}}); 8 secrets (credentials in the file, in log lines, in __ENV).
Output a table: # | finding | line | the run-time symptom that would prove it (which output line, which exit code) |
minimal fix | changes behaviour (yes/no). Write "ok" for a step with no finding. No praise, no summary.
A fix for a secret uses k6/secrets with --secret-source, never __ENV (k6 does not redact environment values).
```

**Good output:** eight rows, several "ok", each finding with a concrete symptom and a small fix.
**Check before you trust it:** reproduce the top finding: run the script and point at the line of output the model
predicted. A finding you cannot reproduce goes back to the model with the output.

### P5.2 Can this test fail?
**When to use:** the most important single review question. Use alone when time is short.
**Attach:** the script (and its last summary if you have one).

```text
<script>{{PASTE}}</script>

List every way the system under test could be broken during this run: it returns 5xx; it returns 200 with the wrong
body; it is slow on one route only; the login fails so nothing else is sent; the script throws in every iteration
(exit 0 in k6); the load generator cannot keep up (dropped iterations). For each: which threshold in this script would
turn the run red, quoting the line, or "none". Then add the missing thresholds (for example checks rate, http_req_failed
rate, a percentile per route, `http_reqs: ['count>=N']`, dropped_iterations), with N and limits marked ASSUMPTION
unless they are in the requirement.
Proof: tell me one command that runs the script against a broken target ({{HOW TO BREAK IT, e.g. stop the app, set
FAULT=slow}}), and what exit code I should see (99 when a threshold fails).
Then run that command yourself (or ask me to) and show me the THRESHOLDS block and the exit code. If it is not 99,
fix the script and run it again: a syntax error exits 107, which is not the same as a failing threshold.
```

**Good output:** a breakage table with "none" rows, added thresholds, and a run that ends with exit code 99.
In the course test, the first version of this prompt did not ask the model to run its fix: the hardened script built a
threshold key with `'http_reqs{name:' + ROUTE + '}'` inside an object literal, a syntax error, and k6 exited 107
(RUNLOG). Running it is what caught that.
**Check before you trust it:** run the broken-target command; `echo $?` must print 99. A 0 means the hardening failed.

### P5.3 Load model audit
**When to use:** the test claims a rate or a user count and you are not sure it really delivers it.
**Attach:** the requirement and the `options` block.

```text
<requirement>{{TEXT}}</requirement>
<options>{{PASTE options}}</options>

Quote the unit in the requirement (users, sessions, requests per second, orders per minute). Say whether it describes
an open model (arrivals do not wait) or a closed model (a fixed population). Check the executor against it, and
`preAllocatedVUs` / `maxVUs` against rate x iteration time. Predict what this configuration does if the server becomes
2 times slower: does the delivered rate drop (closed model), or does k6 start dropping iterations (open model with too
few VUs)? Recommend the change, if any, and the threshold that would catch the problem in a run.
```

**Good output:** a quote, a model decision, a prediction, a concrete fix.
**Check before you trust it:** run once with an injected delay; compare the achieved rate in the summary with the
requirement.

### P5.4 Names and cardinality
**When to use:** the script calls URLs with ids, or dashboards are slow and full of series.
**Attach:** the script, and optionally the list of `name` values from one run.

```text
<script>{{PASTE}}</script>
<names_seen>{{OPTIONAL: the distinct name tag values from a run, e.g. from --out json or the summary}}</names_seen>

Find every request whose URL has a variable part (ids, search terms, dates, tokens). For each: add a name tag with the
route template (method + path with {id}) or use the http.url template literal; show the change. Then check every
threshold and check name that selects by tag: does the tag value exist exactly as written (case, spaces, method)?
A threshold on a tag that is never set passes with no data. Output: the diff, then a table threshold | tag it selects
| set where (line) or NOT SET.
```

**Good output:** a diff adding templates, and a table where every threshold maps to a real line.
**Check before you trust it:** run briefly with `--summary-mode=full`: every threshold's sub-metric shows a count above
zero; distinct `name` values equal the number of routes.

### P5.5 Secrets and data hygiene
**When to use:** before a script goes into a shared repository or CI.
**Attach:** the script, its data files' names, and its README or run commands.

```text
<files>{{PASTE THE SCRIPT AND ANY CONFIG / README / CI LINES}}</files>

Find: passwords, tokens, API keys, cookies and internal host names in code, comments, data files and run commands;
log lines that print response bodies or headers (they can contain tokens or personal data); `--http-debug=full` in
any command; test data that is shared between VUs when it should be unique; users or orders created without cleanup.
For each: file and line | what it is | risk | fix. Fixes: credentials through k6/secrets and --secret-source (values
in __ENV are NOT redacted in logs), hosts through BASE_URL, cleanup in teardown(). Do not print any secret value you
find in your answer: refer to it by line number.
```

**Good output:** a table that refers to secrets by line, never repeats them.
**Check before you trust it:** `git grep` for the patterns the model found and for your known secret names; run with a
deliberate log of a secret and see it redacted.

### P5.6 Hardening diff in two buckets
**When to use:** asking an assistant to "improve" or "fix" a test without it silently changing what is measured.
**Attach:** the script and the review findings you accept.

```text
<script>{{PASTE}}</script>
<accepted_findings>{{THE ROWS FROM P5.1 OR P5.2 YOU AGREE WITH}}</accepted_findings>

Fix the accepted findings and nothing else. Return two separate diffs.
DIFF A, safe changes that do not change load or measurement: tags, names, comments, moving secrets, refactoring.
DIFF B, behaviour changes: anything that changes the executor, rates, VUs, durations, think time, thresholds,
retries, timeouts or which requests are sent. For each change in B: why, and its expected effect on the numbers
(which metric moves, in which direction).
Never loosen a threshold to make a run pass. If a finding seems to need that, stop and say so.
```

**Good output:** a small DIFF A you can apply now and a DIFF B with reasons and expected metric effects.
**Check before you trust it:** apply A, run, compare with the previous run: numbers should be the same within noise.
Apply B only after reading it.

### P5.7 Before you change a threshold: the impact table
**When to use:** someone wants to raise a limit "because it fails sometimes".
**Attach:** the current and proposed threshold, and the value of that metric in your last runs.

```text
Metric: {{e.g. http_req_duration{name:POST /api/orders} p(95)}}. Current threshold: {{e.g. < 400}}. Proposed: {{< 600}}.
<history>
{{THE LAST N RUNS: run id, date, script version, the metric value, pass/fail}}
</history>

Build a table: run | value | passes today | passes with the proposal. Then: how many past failures the proposal would
hide, the headroom between the proposal and the highest value seen, and whether the failures cluster (same dates, same
script version, same environment) in a way that suggests a real regression rather than noise. Recommend: keep, change,
or investigate first, with the reason. Use only the numbers in <history>.
```

**Good output:** the table, the count of hidden failures, a reasoned recommendation.
**Check before you trust it:** recount the passes yourself; the history is small enough.

### P5.8 Browser script review
**When to use:** on any `k6/browser` script.
**Attach:** the script.

```text
<script>{{PASTE A k6/browser SCRIPT}}</script>

Review it against these rules for k6 {{K6_VERSION}}: imports from k6/browser (not k6/experimental/browser);
the scenario that runs it declares `options: { browser: { type: 'chromium' } }`; one context and one page per
iteration, closed in a finally block; every browser call awaited; checks on promises use the async `check` from
k6-utils or await the value first (a plain check on a promise is always true); waits use locators or waitFor, not
fixed sleeps in the page flow; Web Vitals thresholds use browser_web_vital_lcp / inp in ms and cls without a unit, no
FID; cookie banners or pop-ups handled; URLs with ids grouped. Output: rule | ok or finding with line | fix.
```

**Good output:** a row per rule, findings with line numbers.
**Check before you trust it:** run it headless for two iterations; the vitals lines must show values in plausible units.

### P5.9 The adversarial reviewer
**When to use:** a test you rely on as a gate; you want to know if it can be fooled.
**Attach:** the (already reviewed) script.

```text
<script>{{PASTE}}</script>

Act as someone trying to make this test pass while the system is broken. Propose the three smallest changes, to the
script OR to the system's behaviour, that would keep every threshold green while users would suffer (for example: the
server answers 200 with an error page; a slow route stops being called; the login fails silently and no other request
is sent). For each: what in the current script stops it, or "nothing". Then give the thresholds or checks that would
close each gap.
```

**Good output:** three concrete cheats and the guards against them.
**Check before you trust it:** try one cheat for real (for example point one step at a 200 error page) and confirm the
new guard turns the run red.

---

Ideas credited (our wording throughout): the eight steps are the course's own review checklist (section 24); the
two-bucket diff and the threshold impact table follow the "behaviour-aware change control" idea of Grafana's
`k6-test-maintenance` skill (AGPL-3.0; idea credited, text not copied); thresholds as the pass/fail contract, name tags
and cardinality follow the k6 thresholds, tags and HTTP docs; browser rules follow the k6 browser docs; secret handling
follows the k6 secret-source docs.
