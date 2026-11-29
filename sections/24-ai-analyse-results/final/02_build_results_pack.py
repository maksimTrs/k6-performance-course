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
KEEP = ("http_req_duration", "http_req_failed", "http_req_waiting", "http_reqs", "iterations",
        "iteration_duration", "checks", "vus_max", "dropped_iterations", "data_received")

# ---
# Metrics become one flat row each: name -> {type, unit, stat: value}.
# Durations are rounded to 0.01 ms: the model does not need twelve decimals,
# and fewer characters means fewer tokens. Sub-metrics such as
# http_req_duration{name:POST /api/orders} exist only where the script set a threshold.
metrics, thresholds = {}, []
for name, metric in summary["metrics"].items():
    if not name.startswith(KEEP):
        continue
    row = {"type": metric["type"], "unit": "ms" if metric["contains"] == "time" else metric["contains"]}
    for stat, value in metric["values"].items():
        row[stat] = round(value, 2) if metric["contains"] == "time" else round(value, 4)
    metrics[name] = row
    # ---
    # Thresholds become their own list, in plain words: metric, expression, ok.
    # In handleSummary data `ok` is true when the threshold PASSED.
    # (The older --summary-export file writes the opposite sense, false = passed. Do not mix them.)
    for expression, result in (metric.get("thresholds") or {}).items():
        thresholds.append({"metric": name, "expression": expression, "ok": result["ok"]})

# ---
# Checks: name, passes, fails. Groups are flattened; the path keeps them apart.
checks = []


def collect(group):
    for c in group.get("checks", []):
        checks.append({"name": c["name"], "passes": c["passes"], "fails": c["fails"]})
    for sub in group.get("groups", []):
        collect(sub)


collect(summary["root_group"])

# ---
# Run and environment: the context a human analyst would ask for first.
# "p95 went up" means nothing until you know a fault was switched on,
# or that the load generator had 2 CPUs this time and 16 last time.
pack = {
    "pack_version": 1,
    "run": {
        "testid": meta["testid"], "name": meta["run_name"], "script": meta["script"],
        "started_at": meta["started_at"], "ended_at": meta["ended_at"],
        "duration_s": round(summary["state"]["testRunDurationMs"] / 1000, 1),
        "k6_version": meta["k6_version"], "k6_exit_code": meta["k6_exit_code"], "git_sha": meta["git_sha"],
    },
    "environment": {"target": meta["target"], "faults": meta["faults"], "load_generator": meta["load_generator"]},
    "metrics": metrics,
    "thresholds": sorted(thresholds, key=lambda t: (t["ok"], t["metric"])),
    "checks": checks,
}

# ---
# Write it compact and show what we saved. Count characters now; the last lesson of this section turns that into cost.
out = run_dir / "pack.json"
out.write_text(json.dumps(pack, separators=(",", ":")) + "\n")
raw_size, pack_size = (run_dir / "summary.json").stat().st_size, out.stat().st_size
failed = [t for t in thresholds if not t["ok"]]
print(f"{out}: {pack_size} bytes (raw summary {raw_size} bytes, {100 * pack_size // raw_size}% of it)")
print(f"metrics {len(metrics)}, thresholds {len(thresholds)} ({len(failed)} failed), checks {len(checks)}")
for t in failed:
    print(f"  FAILED {t['metric']}  {t['expression']}")
