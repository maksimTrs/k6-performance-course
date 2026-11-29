#!/usr/bin/env python3
"""Recording helper (off camera): the trace id of the newest k6 'request failed' line of one run in Loki.
   k6_failed_trace.py <testid>"""
import json, re, sys, time, urllib.parse, urllib.request

q = '{app="k6", testid="%s"} |= "request failed"' % sys.argv[1]
url = "http://localhost:3100/loki/api/v1/query_range?" + urllib.parse.urlencode(
    {"query": q, "start": str((int(time.time()) - 3600) * 10**9), "limit": 5})
for s in json.load(urllib.request.urlopen(url, timeout=20))["data"]["result"]:
    for _, line in s["values"]:
        m = re.search(r"trace_id=([0-9a-f]{32})", line)
        if m:
            print(m.group(1)); sys.exit(0)
sys.exit(1)
