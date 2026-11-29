# The AI prompt library for performance testing

Copy-paste prompts for k6 v2.4 performance work, from the test plan to the pipeline gate. 81 prompts in nine
chapters, each with: when to use it, the prompt with `{{PLACEHOLDERS}}`, what to attach, what good output looks like,
and the check you must do before you trust it. They work in Claude Code with the k6 MCP server (`k6 x agent init
claude-code`) and the read-only Grafana MCP server, and in any chat assistant (the prompt then asks you to run the
commands and paste the output).

Bonus section of the course "k6 Performance Testing Masterclass: Load Tests, Observability, CI/CD and AI".
Printable copy: `course-materials/prompt-library/k6-ai-prompt-library.pdf` (and `.md`).

## Start here
1. Read [01_how_to_use.md](01_how_to_use.md): the five parts of every prompt and how to adapt one.
2. Load [00_house_rules.md](00_house_rules.md) once (paste it, or keep it as `CLAUDE.md` in your test repository).
3. Pick the chapter for the job.

## The chapters

| File | Lesson | Prompts | For |
|---|---|---|---|
| [00_house_rules.md](00_house_rules.md) | 28.1 | the rules block | k6 v2.4 facts assistants get wrong; the evidence rule |
| [01_how_to_use.md](01_how_to_use.md) | 28.1 | P1.1 - P1.8 | load rules, ask first, label guesses, docs first, quote then conclude, second opinion, slash commands, blank template |
| [02_planning.md](02_planning.md) | 28.2 | P2.1 - P2.9 | stakeholder interview, requirement or wish, make it testable, SLO document, SLOs to thresholds, test types, test plan, number audit, plan critic |
| [03_workload_models.md](03_workload_models.md) | 28.3 | P3.1 - P3.9 | redact logs, traffic queries, workload table, sessions and think time, open or closed, Little's law, scenarios, three mixes, blind spots |
| [04_writing_converting.md](04_writing_converting.md) | 28.4 | P4.1 - P4.9 | requirement to script, OpenAPI suite, HAR, Postman, Playwright, JMeter/Gatling/Locust, secrets and data, modernise old scripts, TypeScript |
| [05_reviewing_hardening.md](05_reviewing_hardening.md) | 28.5 | P5.1 - P5.9 | eight-mistake review, can it fail, load model audit, names and cardinality, secrets, two-bucket hardening, threshold impact, browser review, adversarial reviewer |
| [06_analysing_results.md](06_analysing_results.md) | 28.6 | P6.1 - P6.9 | cited summary, load delivered, comparable runs, explain a comparison, tail vs median, threshold audit, trends, statistics plan, second pass |
| [07_observability_queries.md](07_observability_queries.md) | 28.7 | P7.1 - P7.9 | grounded PromQL, explain a query, PromQL lint, k6 vs Prometheus p95, LogQL, TraceQL, read a trace, flame graphs, agent safety block |
| [08_root_cause_capacity_report.md](08_root_cause_capacity_report.md) | 28.8 | P8.1 - P8.10 | hypotheses and kill-queries, grading, USE/RED sweep, test vs system, Little's law, capacity, report, report audit, three audiences, postmortem |
| [09_ci_gates.md](09_ci_gates.md) | 28.9 | P9.1 - P9.9 | gates per trigger, GitHub Actions, exit-code wrapper, handleSummary, baseline with noise, Jenkins/GitLab port, pipeline security, safe PR comment, explain a red gate |

Also here:
- `inputs/`: the made-up documents the lessons use (a product requirements excerpt, an old script, a Locust file, a
  facts file for the PR comment).
- `tools/check_numbers.py`: checks that every number in an AI-written comment is in the facts it was given (28.9).
- `tests/`: the filled prompts we ran on the build box, and the runner. Results: [RUNLOG.md](RUNLOG.md).
- `out/`: where the lessons ask Claude Code to save what it writes (not committed).

## The rules that never change
- Every claim cites a metric, a log line or a trace id. A number that is not in the inputs is not allowed.
- Every script is validated AND run, and you read the THRESHOLDS block, the exit code and every `level=error` line.
  `validate_script` saying `valid: true` is not proof: k6 exits 0 when an iteration throws.
- The assistant drafts; a person decides the numbers and signs the report.
- Redact before you paste: no tokens, passwords, e-mails or customer data in a prompt.

## Licences and credits
The prompts are our own text. Ideas are credited at the end of each chapter and in the research notes
(`recordings/research/28.1.md` to `28.9.md`). Nothing was copied from Grafana's mcp-k6 prompts or `k6 x agent` skills,
whose repositories carry AGPL-3.0 licence files; they are credited as the source of ideas only.
