# Capstone

| File | What it is |
|---|---|
| `BRIEF.md` | the task: business numbers, SLOs, deliverables, rules |
| `slos.json` | the SLOs for the machine; the test builds its thresholds from this file |
| `CHECKLIST.md` | 22 boxes to grade a solution |
| `plant_release.sh` | deploys the release under test (two hidden faults); `fixed` deploys the release after the fixes |
| `run_capstone.sh` | runs the reference solution end to end |
| `run_pipeline_local.sh` | the pipeline steps of the capstone pipeline lesson without GitHub |
| `compare_runs.py` | before/after table from two k6 summary files |
| `recorded/report_capstone.json` | hand-written model reply for the offline report (no numbers in it, only placeholders) |
| `results/` | created by the runs (summaries, logs, `BEFORE_AFTER.md`, `REPORT.md`); not committed |

The reference solution lives in `sections/25-capstone/final/` (one file per lesson, 25.1 to 25.8).

```bash
# needs SlowShop on 8081 and the observability stack
bash capstone/run_capstone.sh
```
