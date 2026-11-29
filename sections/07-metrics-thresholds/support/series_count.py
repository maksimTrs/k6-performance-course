#!/usr/bin/env python3
"""Counts time series in a k6 JSON output file (k6 run --out json=out.json ...).

A time series = one metric name + one exact set of tag values.
Used in the tags and URL-grouping lessons to SEE tags and the high-cardinality problem.

    python3 support/series_count.py out.json
    python3 support/series_count.py out.json --tags http_req_duration     # show the tags of one sample
"""
import json
import sys
from collections import defaultdict

path = sys.argv[1]
show = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == "--tags" else None

series = defaultdict(set)
names = defaultdict(set)
first = {}
for raw in open(path):
    row = json.loads(raw)
    if row.get("type") != "Point":
        continue
    tags = row["data"].get("tags") or {}
    series[row["metric"]].add(tuple(sorted(tags.items())))
    if "name" in tags:
        names[row["metric"]].add(tags["name"])
    first.setdefault(row["metric"], tags)

if show:
    print(f"tags on the first {show} sample:")
    for key, value in sorted(first.get(show, {}).items()):
        print(f"  {key:20} {value!r}")
    sys.exit(0)

print(f"{'metric':28} {'time series':>11} {'distinct name tags':>19}")
for metric in sorted(series):
    print(f"{metric:28} {len(series[metric]):>11} {len(names[metric]) or '-':>19}")
print(f"{'TOTAL':28} {sum(len(s) for s in series.values()):>11}")
