#!/usr/bin/env python3
"""Prints a Grafana Explore path for one query, ready for a browser or tools/screenshot.sh.

    tools/explore_url.py loki  '{service_name="slowshop"} | testid="x"'  now-15m now
    tools/explore_url.py tempo '{ resource.service.name = "slowshop" }'   now-15m now
    tools/explore_url.py tempo 0af7651916cd43dd8448eb211c80319c           now-1h  now
    tools/explore_url.py prometheus 'sum(rate(k6_http_reqs_total[1m]))'   now-15m now
    tools/explore_url.py pyroscope '{service_name="slowshop"}'            now-15m now [profile type] [group-by label]
"""
import json
import sys
import urllib.parse

ds, query = sys.argv[1], sys.argv[2]
start = sys.argv[3] if len(sys.argv) > 3 else "now-15m"
end = sys.argv[4] if len(sys.argv) > 4 else "now"
if ds == "loki":
    q = {"refId": "A", "expr": query, "queryType": "range"}
elif ds == "tempo":
    q = {"refId": "A", "queryType": "traceql", "query": query, "limit": 20, "tableType": "traces"}
elif ds == "pyroscope":
    q = {
        "refId": "A",
        "labelSelector": query,
        "profileTypeId": sys.argv[5] if len(sys.argv) > 5 else "process_cpu:cpu:nanoseconds:cpu:nanoseconds",
        "queryType": "both",
        "groupBy": [sys.argv[6]] if len(sys.argv) > 6 else [],
    }
else:
    q = {"refId": "A", "expr": query, "range": True, "instant": False, "editorMode": "code", "exemplar": True}
q["datasource"] = {"type": {"pyroscope": "grafana-pyroscope-datasource"}.get(ds, ds), "uid": ds}
panes = {"a": {"datasource": ds, "queries": [q], "range": {"from": start, "to": end}}}
print("/explore?schemaVersion=1&orgId=1&panes=" + urllib.parse.quote(json.dumps(panes, separators=(",", ":"))))
