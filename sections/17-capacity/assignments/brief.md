# Assignment 18: a capacity plan you can defend

Use the capacity lab (`docker compose -p capacity -f scale/compose.yaml up -d`).

## Your task

1. The SLO changes: p95 under **20 ms** (not 100). Measure the capacity of ONE instance again:
   `k6 run -e SLO_P95_MS=20 final/01_breakpoint_to_capacity.js`. Write down the last passing step.
2. Measure TWO instances with the same SLO (port 18092). Compute the scaling factor.
3. Production facts: peak today 3,000 requests/second, growth 50 percent, you want 35 percent headroom
   and N+1. Run `final/02_headroom_plan.py` with YOUR measured capacity and scaling factor.
4. One instance costs 0.12 per hour (example price), average use is 30 percent. What is the cost per
   million requests, and what would a fix that makes each instance 1.5 times faster save per month?
5. Fill in `final/06_capacity_report.md` (copy it) with your numbers. One page.

## Done when

- every number in your report comes from a command output you kept,
- the report states the SLO, the workload mix and the limits of the test,
- you can answer: "what is the first thing that breaks if traffic is twice the plan?"

Solution with the build-box numbers: `assignments/solution.md`.
