#!/usr/bin/env python3
"""Runs every Prometheus query of every provisioned dashboard and says which
panels come back empty. A dashboard that loads is not proof; a query that
returns series is.

    python3 tools/check_dashboards.py                    (testid = the newest run)
    python3 tools/check_dashboards.py --testid my-run-1
    python3 tools/check_dashboards.py --range 30m

Exit code 1 if a query is INVALID. Empty panels are only reported, because
some panels are empty on purpose until something happens (dropped
iterations, deadlocks, a fault being ON).
"""
import argparse
import glob
import json
import os
import sys
import urllib.parse
import urllib.request

PROM = os.environ.get("PROM_URL", "http://localhost:9090")
HERE = os.path.dirname(os.path.abspath(__file__))


def prom(path, **params):
    url = f"{PROM}{path}?{urllib.parse.urlencode(params)}"
    try:
        with urllib.request.urlopen(url, timeout=20) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        return json.load(e)


def newest_testid():
    r = prom("/api/v1/query", query="topk(1, max by (testid) (timestamp(k6_vus)))")
    res = r.get("data", {}).get("result", [])
    return res[0]["metric"]["testid"] if res else ".*"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--testid", default=None)
    ap.add_argument("--range", default="15m")
    args = ap.parse_args()
    testid = args.testid or newest_testid()
    subs = {
        "$__rate_interval": "1m",
        "$__interval": "30s",
        "$__range": args.range,
        "$testid": testid,
        "$scenario": ".*",
        "$name": ".*",
        "$route": ".*",
        "$db": "slowshop",
        "$container": ".*",
        "$instance": ".*",
    }
    print(f"testid={testid} range={args.range} prometheus={PROM}\n")
    bad = 0
    for path in sorted(glob.glob(os.path.join(HERE, "..", "grafana", "dashboards", "*.json"))):
        d = json.load(open(path))
        empty, ok = [], 0
        for p in d["panels"]:
            for t in p.get("targets", []):
                if t.get("datasource", {}).get("type") != "prometheus":
                    continue
                q = t["expr"]
                for k, v in subs.items():
                    q = q.replace(k, v)
                # Range panels: "did this have data at any point in the range?"
                probe = q if t.get("instant") else f"count_over_time(({q})[{args.range}:30s])"
                r = prom("/api/v1/query", query=probe)
                if r.get("status") != "success":
                    bad += 1
                    print(f"  INVALID  {d['title']} / {p['title']} [{t['refId']}]: {r.get('error')}")
                elif not r["data"]["result"]:
                    empty.append(f"{p['title']} [{t['refId']}]")
                else:
                    ok += 1
        print(f"{d['title']}: {ok} queries with data, {len(empty)} empty")
        for e in empty:
            print(f"    empty: {e}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
