#!/usr/bin/env python3
"""Recording helper (off camera): print the newest trace id (or its testid) matching a TraceQL query.
   latest_trace.py '<traceql>' [id|slowest|testid] [minutes=15]"""
import json, sys, time, urllib.parse, urllib.request

q = sys.argv[1]; what = sys.argv[2] if len(sys.argv) > 2 else "id"; mins = int(sys.argv[3]) if len(sys.argv) > 3 else 15
now = int(time.time())
url = "http://localhost:3200/api/search?" + urllib.parse.urlencode({"q": q, "start": now - mins * 60, "end": now + 60, "limit": 50})
for _ in range(24):
    t = json.load(urllib.request.urlopen(url, timeout=20)).get("traces", [])
    if t:
        break
    time.sleep(5)
if what == "slowest":
    # durationMs is missing when the root span (k6's side) never reached Tempo: use the longest matched span.
    def dur(x):
        spans = [s for ss in x.get("spanSets", []) or [x.get("spanSet", {})] for s in ss.get("spans", [])]
        return max([int(x.get("durationMs", 0)) * 1_000_000] + [int(s.get("durationNanos", 0)) for s in spans])
    t.sort(key=lambda x: -dur(x))
else:
    t.sort(key=lambda x: -int(x.get("startTimeUnixNano", 0)))
tid = t[0]["traceID"].zfill(32)
if what in ("id", "slowest"):
    print(tid)
else:
    tr = json.load(urllib.request.urlopen(f"http://localhost:3200/api/traces/{tid}", timeout=20))
    for b in tr["batches"]:
        for ss in b["scopeSpans"]:
            for s in ss["spans"]:
                for a in s.get("attributes", []):
                    if a["key"] == "testid":
                        print(list(a["value"].values())[0]); sys.exit(0)
