#!/usr/bin/env python3
# Read a flame graph as a table: which functions cost the most
# Run:  python3 08_top_functions.py slowshop 3m                       CPU, last 3 minutes
#       python3 08_top_functions.py slowshop 3m lock                  time spent waiting for locks
#       python3 08_top_functions.py slowshop 3m cpu 'span_name="POST /api/orders"'
# A flame graph is a picture of a tree. This prints the same data as a
# list, which is easier to paste into a report and to compare between runs.

# --- keep
# Setup that is not typed on camera.
import json
import sys
import time
import urllib.request

PYROSCOPE = "http://localhost:4040"
TYPES = {
    "cpu": "process_cpu:cpu:nanoseconds:cpu:nanoseconds",
    "alloc": "memory:alloc_in_new_tlab_bytes:bytes:space:bytes",
    "lock": "mutex:delay:nanoseconds:mutex:count",
}
service = sys.argv[1] if len(sys.argv) > 1 else "slowshop"
window = sys.argv[2] if len(sys.argv) > 2 else "3m"
kind = sys.argv[3] if len(sys.argv) > 3 else "cpu"
extra = sys.argv[4] if len(sys.argv) > 4 else ""
seconds = int(window[:-1]) * {"s": 1, "m": 60, "h": 3600}[window[-1]]

# ---
# Ask Pyroscope for ONE merged flame graph of everything that matches:
# a profile type, a label selector (like Prometheus), a time range.
# Every 15 seconds the app uploaded a small profile; the server adds
# them up. That merge is why a longer test gives a sharper picture.
now_ms = int(time.time() * 1000)
selector = "{" + f'service_name="{service}"' + (", " + extra if extra else "") + "}"
body = {"profile_typeID": TYPES[kind], "label_selector": selector, "start": now_ms - seconds * 1000, "end": now_ms, "max_nodes": 16384}
req = urllib.request.Request(
    f"{PYROSCOPE}/querier.v1.QuerierService/SelectMergeStacktraces",
    data=json.dumps(body).encode(),
    headers={"Content-Type": "application/json"},
)
flame = json.load(urllib.request.urlopen(req, timeout=30)).get("flamegraph")
if not flame or not flame.get("levels") or not flame.get("total"):
    sys.exit(f"no {kind} profile for {selector} in the last {window}")

# ---
# The answer is the flame graph itself: "names" is the list of function
# names, "levels" is one list per depth of the stack. In each level the
# numbers come in groups of four: offset, total, self, index into names.
#   total = time in this function AND everything it called (the bar's width)
#   self  = time in this function's own code (the part with nothing above it)
names, total = flame["names"], int(flame["total"])
self_time, total_time = {}, {}
for level in flame["levels"]:
    v = [int(x) for x in level["values"]]
    for i in range(0, len(v), 4):
        name = names[v[i + 3]]
        if name == "total":  # the root bar: everything
            continue
        total_time[name] = total_time.get(name, 0) + v[i + 1]
        self_time[name] = self_time.get(name, 0) + v[i + 2]

# ---
# Two rankings answer two different questions.
# By SELF: where is the CPU actually burning? Often library code
# (hashing, JSON, the database driver).
# By TOTAL, our own packages only: which of OUR methods is responsible
# for calling all that? That is the line you can change.
unit = {"cpu": ("s", 1e9), "lock": ("s", 1e9), "alloc": ("MB", 1e6)}[kind]
print(f"{kind} profile of {selector}, last {window}: total {total / unit[1]:.2f} {unit[0]}\n")
print("Top 12 by SELF time (where it burns)")
for name, v in sorted(self_time.items(), key=lambda kv: -kv[1])[:12]:
    print(f"  {100 * v / total:5.1f}%  {v / unit[1]:8.2f} {unit[0]}  {name[:95]}")
print("\nTop 12 of our own code (com.slowshop) by TOTAL time (who is responsible)")
ours = [(n, v) for n, v in total_time.items() if "slowshop" in n.lower()]
for name, v in sorted(ours, key=lambda kv: -kv[1])[:12]:
    print(f"  {100 * v / total:5.1f}%  {v / unit[1]:8.2f} {unit[0]}  {name[:95]}")
