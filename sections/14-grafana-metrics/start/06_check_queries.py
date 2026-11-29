#!/usr/bin/env python3
"""Helper: runs every promql block of 06_dashboard_queries.md
against Prometheus, for one testid, and says which have data.

    python3 06_check_queries.py dash-demo
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

PROM = os.environ.get("PROM_URL", "http://localhost:9090")
testid = sys.argv[1] if len(sys.argv) > 1 else "dash-demo"
text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "06_dashboard_queries.md")).read()
blocks = re.findall(r"## (.+?)\n.*?```promql\n(.+?)```", text, flags=re.S)
# Sections with two blocks: findall only catches the first; catch all blocks with their nearest heading.
blocks = []
heading = ""
for part in re.split(r"(^## .+$)", text, flags=re.M):
    if part.startswith("## "):
        heading = part[3:].strip()
    else:
        for q in re.findall(r"```promql\n(.+?)```", part, flags=re.S):
            blocks.append((heading, q.strip()))

subs = {"$__rate_interval": "1m", "$__interval": "30s", "$__range": "30m", "$testid": testid, "$scenario": ".*", "$name": ".*"}
bad = 0
for heading, q in blocks:
    for k, v in subs.items():
        q = q.replace(k, v)
    probe = f"count_over_time(({q})[30m:30s])"
    url = f"{PROM}/api/v1/query?{urllib.parse.urlencode({'query': probe})}"
    try:
        r = json.load(urllib.request.urlopen(url, timeout=20))
    except urllib.error.HTTPError as e:
        r = json.load(e)
    if r.get("status") != "success":
        bad += 1
        state = "INVALID " + r.get("error", "")
    else:
        n = len(r["data"]["result"])
        state = f"{n} series" if n else "empty"
    print(f"{heading[:62]:<62} {state}")
sys.exit(1 if bad else 0)
