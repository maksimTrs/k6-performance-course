#!/usr/bin/env python3
# Reads a "k6 run --summary-export" file made by 01_breakpoint_to_capacity.js and prints
# the capacity number: the highest step where p95, error rate and dropped iterations all
# passed, with no failed step below it.
#   python3 capacity_from_summary.py results/scale_one.json
# In the export, "thresholds": {"p(95)<100": false} means the threshold was NOT crossed
# (false = OK).
import json
import sys

m = json.load(open(sys.argv[1]))["metrics"]


def ok(name):
    return name in m and not any(m[name].get("thresholds", {"x": True}).values())


best = 0
steps = sorted(k for k in m if k.startswith("http_req_duration{step:") and "warmup" not in k)
for key in steps:
    step = key.split("step:")[1].rstrip("}")
    if ok(key) and ok("http_req_failed{step:%s}" % step) and ok("dropped_iterations{scenario:step_%s}" % step):
        best = int(step)
    else:
        break
print(best)
