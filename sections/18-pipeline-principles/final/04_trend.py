#!/usr/bin/env python3
"""Storing results and trends (the reading side).

Reads every run record written by 04_store_results.js, prints the trend and
writes one CSV that a spreadsheet, Jenkins or Grafana can plot.

    python3 04_trend.py results/history
"""
# --- keep
# Standard library imports and the command line. Already there, not typed.
import csv
import json
import statistics
import sys
from pathlib import Path

history_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "results/history")
FIELDS = ["finished_at", "testid", "commit", "passed", "requests_per_second", "p95_ms", "p99_ms", "error_rate"]

# ---
# Load every record and put them in time order.
# The file name is the test id, which is not a date, so sort by the timestamp
# inside the record. A broken file is skipped, not fatal: one bad run must not
# hide the history of all the good ones.
runs = []
for path in history_dir.glob("*.json"):
    try:
        runs.append(json.loads(path.read_text(encoding="utf-8")))
    except json.JSONDecodeError:
        print(f"skipped unreadable record: {path.name}", file=sys.stderr)
runs.sort(key=lambda r: r["finished_at"])

if not runs:
    sys.exit(f"no run records in {history_dir}")

# ---
# Write the CSV. It is rebuilt from the records on every call, so it can never
# drift away from them. The records are the truth, the CSV is a view.
csv_path = history_dir / "history.csv"
with csv_path.open("w", newline="", encoding="utf-8") as fh:
    writer = csv.DictWriter(fh, fieldnames=FIELDS, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(runs)

# ---
# Print the trend. Each run is compared with the MEDIAN of the runs before it,
# not with the single run before it. One noisy run moves a median very little,
# so one slow night does not make every later build look fast.
print(f"{'testid':<16}{'commit':<10}{'pass':<6}{'p95 ms':>9}{'vs median':>11}")
for i, run in enumerate(runs):
    earlier = [r["p95_ms"] for r in runs[:i]]
    if earlier:
        median = statistics.median(earlier)
        change = f"{(run['p95_ms'] - median) / median * 100:+.0f}%"
    else:
        change = "first"
    verdict = "yes" if run["passed"] else "NO"
    print(f"{run['testid']:<16}{run['commit']:<10}{verdict:<6}{run['p95_ms']:>9.2f}{change:>11}")

print(f"\n{len(runs)} runs -> {csv_path}")
