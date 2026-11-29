#!/usr/bin/env python3
"""Helper: CPU time of a service split by one profile label.

    python3 09_profile_by_label.py quickpizza k6_scenario 3m
    python3 09_profile_by_label.py quickpizza k6_name 3m
    python3 09_profile_by_label.py slowshop span_name 5m

Same question Grafana answers with "Group by" in the Pyroscope explorer.
"""
import json
import sys
import time
import urllib.request

PYROSCOPE = "http://localhost:4040"
CPU = "process_cpu:cpu:nanoseconds:cpu:nanoseconds"
service = sys.argv[1] if len(sys.argv) > 1 else "quickpizza"
label = sys.argv[2] if len(sys.argv) > 2 else "k6_scenario"
window = sys.argv[3] if len(sys.argv) > 3 else "3m"
seconds = int(window[:-1]) * {"s": 1, "m": 60, "h": 3600}[window[-1]]
now = int(time.time() * 1000)


def call(method, body):
    req = urllib.request.Request(f"{PYROSCOPE}/querier.v1.QuerierService/{method}", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=30))


selector = "{" + f'service_name="{service}"' + "}"
labels = call("LabelNames", {"matchers": [selector], "start": now - seconds * 1000, "end": now}).get("names", [])
print(f"labels on {service} profiles: {', '.join(n for n in labels if not n.startswith('__'))}\n")

series = call("SelectSeries", {"profile_typeID": CPU, "label_selector": selector, "start": now - seconds * 1000, "end": now, "group_by": [label], "step": 15}).get("series", [])
rows = []
for s in series:
    name = next((lv["value"] for lv in s.get("labels", []) if lv["name"] == label), "(no label: not from k6)")
    cpu = sum(float(p["value"]) for p in s.get("points", [])) / 1e9
    rows.append((cpu, name))
total = sum(r[0] for r in rows) or 1
print(f"CPU seconds of {service} in the last {window}, by {label}")
for cpu, name in sorted(rows, reverse=True)[:15]:
    print(f"  {cpu:8.2f} s  {100 * cpu / total:5.1f}%  {name}")
if not rows:
    print("  no data")
