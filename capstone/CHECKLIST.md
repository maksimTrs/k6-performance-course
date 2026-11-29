# Capstone checklist

Tick a box only if you can point at the file or the output that proves it. 22 boxes;
18 or more with every box in "Gate" ticked is a pass.

## Workload model
- [ ] The arrival rate of each journey is derived from the brief, with the arithmetic written down.
- [ ] Growth (30 percent) is applied once, not forgotten and not applied twice.
- [ ] The executors are arrival-rate executors; no `sleep()` is used to "set" the request rate.
- [ ] The spike is a separate profile or scenario and only multiplies browse traffic.

## Scripts and data
- [ ] Three journeys exist and each request has a `name` tag without ids in it.
- [ ] Users come from data (many accounts), log in outside the measured part, tokens are reused.
- [ ] Checks look at content (a field, a count), not only at the status code.
- [ ] A write journey really writes (an order id comes back) and the test says how to reset the data.

## Gate
- [ ] Thresholds are generated from `capstone/slos.json`; no SLO number is typed twice.
- [ ] Every SLO line of the brief (S1 to S5) has a threshold.
- [ ] `k6 run` exits non-zero on the faulty release and zero on the fixed one.
- [ ] A smoke profile finishes in under 30 seconds and uses the same script.

## Observability
- [ ] The run is sent with `--out opentelemetry` and a unique `testid` tag.
- [ ] You can name the dashboard and panel that showed each problem.
- [ ] Load generator health was checked (dropped iterations, CPU).

## Bottlenecks
- [ ] Two faults are named correctly (compare with `capstone/plant_release.sh` afterwards).
- [ ] For each: symptom in k6, server-side evidence, fix, re-test at the SAME load.
- [ ] The before/after table is generated from summary files, not typed.

## Pipeline
- [ ] Smoke runs on pull requests; the load profile runs on a schedule or on demand.
- [ ] The summary JSON (and the report) are kept as artifacts; the job fails when the gate fails.

## Report
- [ ] One page, readable by a non-engineer: verdict first, then the numbers, then the risks.
- [ ] Every number in the AI-drafted text was compared with the summary file (the script does this) and the
      report says what was NOT tested.
