# Capstone: every command, query and dashboard link shown on screen

Generated from the lesson scene files (lane 10). `${...}` are filled in at recording time:
`${TRACE}` = a trace id picked from the search result, `${FROM}`/`${TO}` = the time range of the run.

## Capstone brief: the requirements and the SLOs

terminal:
```
python3 -m json.tool capstone/slos.json | head -40
```

terminal:
```
python3 -m json.tool capstone/slos.json | tail -12
```

terminal:
```
bash capstone/plant_release.sh; curl -s localhost:8081/health; echo
```

## Capstone: the workload model

terminal:
```
k6 run --quiet -e PROFILE=load start/02_workload_model.js 2>&1 | grep -o 'msg="[^"]*"'
```

terminal:
```
k6 run --quiet -e PROFILE=spike start/02_workload_model.js 2>&1 | grep -o 'msg="[^"]*"'
```

## Capstone: scripts and data

terminal:
```
k6 run -e PROFILE=smoke --summary-mode full start/04_thresholds_gate.js
```

terminal:
```
echo "exit code: $?"
```

## Capstone: thresholds and the gate

terminal:
```
bash ../../capstone/plant_release.sh
```

terminal:
```
k6 run -e PROFILE=short start/04_thresholds_gate.js; echo "exit code: $?"
```

terminal:
```
bash ../../capstone/plant_release.sh fixed
```

## Capstone: dashboards for the run

terminal:
```
bash start/05_dashboards_run.sh short 2>&1 | tee /tmp/run26.log | tail -n 22
```

## Capstone: find and fix two bottlenecks

terminal:
```
bash start/06_find_fix_bottlenecks.sh 2>&1 | tee /tmp/fix26.log
```

Grafana Explore, tempo:
```
{ resource.service.name = "slowshop" && duration > 2s }
```

Grafana Explore, tempo:
```
${TRACE}
```

Grafana dashboard:
```
http://localhost:3000/d/database-postgres/?from=now-8m&to=now
```

## Capstone: the pipeline

terminal:
```
bash capstone/run_pipeline_local.sh smoke
```

## Capstone: the AI-assisted report and the checklist

terminal:
```
AI_PROVIDER=fake python3 start/08_ai_report.py ../../capstone/results/after.json > ../../capstone/results/REPORT.md; echo "report exit code: $?"
```
