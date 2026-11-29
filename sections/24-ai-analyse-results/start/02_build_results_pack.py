#!/usr/bin/env python3
# A results pack an LLM can read.
# Turns one test run (k6 summary + thresholds + run metadata + environment) into ONE small JSON file.
#   python3 sections/24-ai-analyse-results/final/02_build_results_pack.py ai/analysis/runs/baseline
import json
import pathlib
import sys

# --- keep
# Input: a run folder made by ai/analysis/run_test.sh. Output: pack.json in the same folder.
run_dir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "ai/analysis/runs/baseline")
summary = json.loads((run_dir / "summary.json").read_text())
meta = json.loads((run_dir / "metadata.json").read_text())

# ---
# Why not paste the raw summary into the model? Three reasons.
# It is big (most of it is ids and zero-value metrics), it has no run context
# (which build? which faults? how big was the load generator?), and a threshold
# result is buried inside each metric. A pack is small, flat and complete.


# ---
# Metrics become one flat row each: name -> {type, unit, stat: value}.
# Durations are rounded to 0.01 ms: the model does not need twelve decimals,
# and fewer characters means fewer tokens. Sub-metrics such as
# http_req_duration{name:POST /api/orders} exist only where the script set a threshold.

    # ---
    # Thresholds become their own list, in plain words: metric, expression, ok.
    # In handleSummary data `ok` is true when the threshold PASSED.
    # (The older --summary-export file writes the opposite sense, false = passed. Do not mix them.)


# ---
# Checks: name, passes, fails. Groups are flattened; the path keeps them apart.


# ---
# Run and environment: the context a human analyst would ask for first.
# "p95 went up" means nothing until you know a fault was switched on,
# or that the load generator had 2 CPUs this time and 16 last time.


# ---
# Write it compact and show what we saved. Count characters now; the last lesson of this section turns that into cost.
