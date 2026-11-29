# Section 28 (bonus): the AI prompt library for performance testing

The code folder of section 28 (folders keep the old numbering; 27 was free). The material lives in
`ai/prompts/library/` (the library, 81 prompts in nine chapter files, its README, inputs, tools, tests and RUNLOG.md);
the prompts typed on camera are `ai/prompts/lessons/28.*.md`. `start/` and `final/` are empty on purpose: no lesson
types code. Claude Code on camera runs in the repo root and writes to `ai/prompts/library/out/` (not committed).

| Ref | Title | Library file | Prompts used on camera (lesson files) | Checked by us on camera |
|---|---|---|---|---|
| 28.1 | How to use this prompt library and adapt any prompt | 00_house_rules.md, 01_how_to_use.md | P1.2 `28.1_ask_first.md`, P1.4 `28.1_docs_first.md` | `k6 run -q ai/prompts/library/out/qp_smoke.js` |
| 28.2 | Prompts for planning: requirements, SLOs and the test plan | 02_planning.md | P2.2 `28.2_requirement_or_wish.md`, P2.5 `28.2_slo_to_thresholds.md` | `grep -c -F` of two quotes; the thresholds of `ai/analysis/k6/shop_browse_buy.js` |
| 28.3 | Prompts for workload models from logs and analytics | 03_workload_models.md | P3.2 `28.3_traffic_queries.md`, P3.6 `28.3_littles_law.md` | the generated script run, then `sections/06-workload-modelling/final/07_log_to_profile.py` |
| 28.4 | Prompts for writing and converting k6 scripts | 04_writing_converting.md | P4.8 `28.4_modernise.md`, P4.6 `28.4_locust_mapping.md` | `k6 inspect` + grep for removed names; request count in the Locust file |
| 28.5 | Prompts for reviewing and hardening k6 scripts | 05_reviewing_hardening.md | P5.1 `28.5_eight_mistakes.md`, P5.2 `28.5_can_it_fail.md` | run the assignment script; run m6 flawed (exit 0) and hardened (exit 99) |
| 28.6 | Prompts for analysing results and spotting regressions | 06_analysing_results.md | P6.1 `28.6_run_summary.md`, P6.3 `28.6_comparable.md` | `jq` of two cited values; `diff` of the two metadata files |
| 28.7 | Prompts for observability: PromQL, LogQL, TraceQL and flame graphs | 07_observability_queries.md | P7.1 `28.7_promql.md`, P7.6 `28.7_traceql.md` | the reference query and one trace id in Grafana Explore |
| 28.8 | Prompts for root cause, capacity and the stakeholder report | 08_root_cause_capacity_report.md | P8.1+P8.2 `28.8_hypotheses.md`, P8.7 `28.8_report.md` | `investigation.json` of section 25; the numbers in the draft |
| 28.9 | Prompts for CI pipelines and performance gates | 09_ci_gates.md | P9.3 `28.9_exit_code_wrapper.md`, P9.8 `28.9_safe_pr_comment.md` | the wrapper on `01_exit_codes.js MODE=threshold`; `tools/check_numbers.py` |

Plans: `recordings/briefs/s28_*.plan.md`; scenes: `recordings/scenes/s28_*.yaml` (+ `_s28.yaml`); research:
`recordings/research/28.*.md`. Recorder note: `CODE_FOLDER` in `recorder/record_lesson.py` needs `28: "27-prompt-library"`.
Data note: 28.6 to 28.8 read the kept section 25 runs (`ai/analysis/runs/`, 2026-11-18 19:22 UTC); 28.7 and 28.8 also
need that window still in Prometheus, Loki and Tempo.
