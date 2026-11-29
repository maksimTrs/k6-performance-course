# Section 24: AI to analyse results

Everything runs offline by default (`AI_PROVIDER=fake` replays hand-written replies in `ai/analysis/recorded/`,
each labelled as hand-written). `--live` calls the Anthropic API (`claude-opus-5-5`, key from the environment).
Data comes from two real runs on the build box, kept in `ai/analysis/runs/` (baseline, and candidate with the
`slow_supplier` fault on).

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 24.1 | The rule: every claim cites a metric, a log line or a trace | code | `final/01_evidence_validator.py` | `python3 sections/24-ai-analyse-results/final/01_evidence_validator.py` | Good reply: 6 accepted. Careless reply: 1 accepted, 4 rejected with reasons, verdict contradiction flagged |
| 24.2 | A results pack an LLM can read | code | `final/02_build_results_pack.py` | `bash ai/analysis/run_test.sh candidate slow_supplier && python3 sections/24-ai-analyse-results/final/02_build_results_pack.py ai/analysis/runs/candidate` | 9,000-byte summary becomes a 3,917-byte pack: 16 metrics, 9 thresholds (2 failed), 6 checks |
| 24.3 | First analysis: the plain-language summary | code | `final/03_analyse_run.py` | `python3 sections/24-ai-analyse-results/final/03_analyse_run.py ai/analysis/runs/candidate` (add `--live` with a key) | Markdown summary, each finding followed by its references |
| 24.4 | Comparing runs and spotting regressions | code | `final/04_compare_runs.py` | `python3 sections/24-ai-analyse-results/final/04_compare_runs.py ai/analysis/runs/baseline ai/analysis/runs/candidate` | A table with 4 regressions, 6 "too_few_samples", "not comparable because fault differs"; exit code 1 |
| 24.5 | Giving the AI eyes: Grafana MCP server | install + code | `final/05_grafana_mcp.install.md`, `final/05_grafana_mcp_queries.py` | `MCP_GRAFANA_BIN=~/bin/mcp-grafana python3 sections/24-ai-analyse-results/final/05_grafana_mcp_queries.py ai/analysis/runs/candidate` | 80 tools; p95 per endpoint from Prometheus; supplier outbound p95 2.29 s; "Read timed out" log lines; three trace ids |
| 24.6 | Root-cause hypotheses, then verifying them | code | `final/06_root_cause_workflow.md` (prompt + expected tool calls), `final/06_root_cause_replay.py` | `MCP_GRAFANA_BIN=~/bin/mcp-grafana python3 sections/24-ai-analyse-results/final/06_root_cause_replay.py ai/analysis/runs/candidate` | H1 REJECTED, H2 REJECTED, H3 CONFIRMED with a trace id; `investigation.json` with 6 tool calls |
| 24.7 | Grafana Assistant investigations | demo, needs-owner-account | `final/07_grafana_assistant.md` | (owner records in Grafana Cloud) | The same investigation inside Grafana Cloud |
| 24.8 | An AI comment on every pull request | code | `final/08_ai_pr_comment.yml`, `final/08_post_pr_comment.py` | `python3 sections/24-ai-analyse-results/final/08_post_pr_comment.py ai/analysis/runs/candidate --dry-run` | The comment: facts first, regression table, AI summary folded |
| 24.9 | Drafting the stakeholder report | code | `final/09_draft_report.py` | `python3 sections/24-ai-analyse-results/final/09_draft_report.py ai/analysis/runs/candidate` | A one-page DRAFT in plain words with a sign-off line |
| 24.10 | Limits: hallucinated causes, privacy, cost, sign-off | theory + code | `final/10_limits.md`, `final/10_redact_and_estimate.py` | `python3 sections/24-ai-analyse-results/final/10_redact_and_estimate.py ai/samples/quickpizza-session.har` | 5 secrets redacted from a HAR; cost estimate per analysis |
| A | Assignment: analyse your own run | assignment | `assignments/brief.md`, `assignments/solution/` | see brief | A pack, a checked summary and one rejected hallucination |

Count: code 8 (24.5 also has an install file), demo 1 (needs-owner-account), theory 1 (with a script).

Order to run from scratch: `run_test.sh baseline`, `run_test.sh candidate slow_supplier`, then 02 (both runs),
03, 04, 05, 06, 08, 09. Lessons 05 and 06 need the observability stack (Grafana on 3000) and must run within
the stack's retention of the candidate run, because they query its time window.
