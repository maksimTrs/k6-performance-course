# Section 26: Capstone

The brief, the SLOs and the checklist are in `capstone/`. The lesson files in `final/` ARE the reference
solution: 02 and 03 are modules, 04 is the test entry point that imports them, 05 to 08 wrap it.
Everything end to end: `bash capstone/run_capstone.sh` (about 6 minutes). Target: SlowShop on 8081 + the stack.

Pieces reused from earlier sections: `sections/16-bottleneck-lab/fault.sh` and `evidence.sh` (the evidence
trail), `stack/observability/k6-otel.env` (Section 14), `ai/analysis/llm.py` (Section 24, offline `AI_PROVIDER=fake`).

| ref | title | class | file | run command | what the viewer sees |
|---|---|---|---|---|---|
| 26.1 | Capstone brief: the requirements and the SLOs | theory (document walk-through) | `final/01_brief_and_slos.md` + `capstone/BRIEF.md`, `capstone/slos.json`, `capstone/CHECKLIST.md` | `cat capstone/BRIEF.md`; `python3 -m json.tool capstone/slos.json`; `bash capstone/plant_release.sh` | the business question, the traffic table in sessions per hour, six SLO lines, the same numbers as JSON, seven deliverables and the 22-box checklist |
| 26.2 | Capstone: the workload model | code | `final/02_workload_model.js` | `k6 run -e PROFILE=load final/02_workload_model.js` | the arithmetic printed, no load sent: browse 1170/min, buy 156/min, report 39/min, VU ranges, "requests/second at peak: 72.2" |
| 26.3 | Capstone: scripts and data | code | `final/03_scripts_and_data.js` | `k6 run -e PROFILE=smoke final/04_thresholds_gate.js` | 200 users logged in during setup, then 2 browse, 1 buy and 1 report iteration; every content check green; request names without ids |
| 26.4 | Capstone: thresholds and the gate | code | `final/04_thresholds_gate.js` | `bash capstone/plant_release.sh`; `k6 run -e PROFILE=short final/04_thresholds_gate.js; echo $?` then `bash capstone/plant_release.sh fixed` and the same command | thresholds generated from `slos.json` (one per SLO line); exit code 99 with the failing request names on the faulty release, exit code 0 on the fixed one |
| 26.5 | Capstone: dashboards for the run | code | `final/05_dashboards_run.sh` | `bash final/05_dashboards_run.sh short` | a unique testid, the run, four Grafana links with this run's time range, "requests seen by Prometheus: N"; then Grafana: k6 test run > "p95 by request name", SlowShop service, Database |
| 26.6 | Capstone: find and fix two bottlenecks | code | `final/06_find_fix_bottlenecks.sh` | `bash final/06_find_fix_bottlenecks.sh` | run 1 fails on recommendations and "my orders"; evidence for each (supplier call about 3 s in traces; Seq Scan on orders); two fixes; run 2 passes; generated table `capstone/results/BEFORE_AFTER.md` with "fixed" in the verdict column |
| 26.7 | Capstone: the pipeline | code (workflow file; steps run locally) | `final/07_pipeline.yml` | `bash capstone/run_pipeline_local.sh smoke` (the same steps without GitHub) | smoke on pull requests, load on a schedule, the gate step with no `continue-on-error`, artifacts kept; locally: summary + report files and "gate exit code: 0" |
| 26.8 | Capstone: the AI-assisted report and the checklist | code | `final/08_ai_report.py` | `python3 final/08_ai_report.py ../../capstone/results/after.json` (from the section folder; add `--live` with your own key) | verdict computed by the script, SLO table, plain-language sections whose numbers are placeholders filled from the summary, "Not tested" list, "Draft problems found: none"; then the checklist ticked box by box |

Assignment: the capstone itself. `assignments/brief.md` points at `capstone/BRIEF.md`; grade with `capstone/CHECKLIST.md`.
