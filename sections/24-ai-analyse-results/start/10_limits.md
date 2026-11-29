# 24.10 Limits: hallucinated causes, privacy, cost, when a human signs off

Class: theory, with one small script (`10_redact_and_estimate.py`) and three things we measured in this section.

## 1. Hallucinated causes
A model given only client-side numbers will still name a server-side cause. `analysis_hallucinated.json` is a
hand-written example of that reply; the validator in lesson 24.1 rejects 4 of its 5 findings and flags its
verdict. What the validator cannot catch: a finding with real numbers and a wrong interpretation. Defences,
in order of strength:
1. Thresholds decide pass or fail. The model never does (lessons 24.3, 24.8).
2. Arithmetic detects regressions. The model explains a table it was given (24.4).
3. A cause needs a query, a trace id or a log line, from two kinds of data (24.6).
4. The model is asked what it cannot tell, and that list is printed, not hidden.

## 2. Tools that say "valid" when they are not
Measured in Section 23: the k6 MCP tool `validate_script` returned `"valid": true` for a script that threw a
TypeError on every iteration, because k6 exits 0. A threshold on a metric with no samples passes. An AI
pipeline built on green flags inherits every one of these. Always gate on counts as well as rates
(`http_reqs: ['count>=N']`), and read stderr.

## 3. Privacy
What can leave your network when you paste performance data into a hosted model:
- **HAR files**: tokens, cookies, emails, request bodies. Our own 16-request sample has 5 token or password
  hits; run the script on it.
- **The new machine-readable summary** (`--new-machine-readable-summary`): we found it embeds the full test
  script source under `config.script`. A hard-coded secret in the script travels with the summary.
- **Logs and traces** fetched through an MCP server: user ids, SQL with literals, internal host names.
- **Results packs**: ours contain metric names, a host name and a git sha. Usually fine; decide once.
Rules: redact before sending; use test accounts and test environments; read your provider's retention and
training terms and your company's policy before the first real run; give MCP servers read-only credentials
(`mcp-grafana --disable-write`, a Viewer service account).

## 4. Cost
The pack for one run is under 4,000 bytes, about 1,000 tokens; one analysis with `claude-opus-5-5` is a few
cents (the script prints the estimate from current list prices; put prices in config, they change). The
expensive mistakes are structural: sending raw `--out json` output, letting an agent run unbounded log
queries, re-analysing every commit instead of every pull request. Cap tool calls in the prompt (24.6 uses 10).

## 5. When a human signs off
| Decision | Who decides | The AI's part |
|---|---|---|
| Pass or fail | thresholds (code) | none |
| Was there a regression | comparison rules (code) | wording |
| What is the cause | an engineer, from cited evidence | hypotheses and queries |
| What to fix and when | the owning team | options |
| Go or no-go for a release | a named person | a draft marked DRAFT |
The report from lesson 24.9 ends with a signature line for this reason.

## 6. What was not run with a real model
No model was called anywhere in the build of this section: the build box has no key and no login. Every
"AI" output in the repository is a hand-written recorded reply, labelled inside its file. The `--live` path
was run up to the API boundary only (it stops at authentication). Before recording, run each `--live` command
once with a key and compare the real replies with the recorded ones; expect different wording and, sometimes,
a rejected finding. That is the validator doing its job, and worth showing on camera.
