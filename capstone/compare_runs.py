#!/usr/bin/env python3
# Before/after table for two k6 summary exports, one row per request named in slos.json.
#   python3 capstone/compare_runs.py capstone/results/before.json capstone/results/after.json
import json
import sys
from pathlib import Path

slos = json.loads((Path(__file__).parent / "slos.json").read_text())
before, after = (json.loads(Path(p).read_text())["metrics"] for p in sys.argv[1:3])


def p95(metrics, request):
    m = metrics.get("http_req_duration{name:%s}" % request)
    return m["p(95)"] if m else float("nan")


def failed(metrics):
    f = metrics["http_req_failed"]
    return 100 * f.get("value", f.get("rate", 0))


print("| request | SLO p95 ms | before p95 ms | after p95 ms | verdict |")
print("|---|---|---|---|---|")
for slo in slos["slos"]:
    b, a = p95(before, slo["request"]), p95(after, slo["request"])
    verdict = "meets SLO" if a < slo["p95_ms"] else "STILL FAILS"
    if b >= slo["p95_ms"] > a:
        verdict = "fixed"
    print("| %s | %d | %.1f | %.1f | %s |" % (slo["request"], slo["p95_ms"], b, a, verdict))
print()
print("failed requests: before %.2f%%, after %.2f%% (limit %.2f%%)" % (failed(before), failed(after), 100 * slos["error_rate_max"]))
print("requests per second: before %.1f, after %.1f" % (before["http_reqs"]["rate"], after["http_reqs"]["rate"]))
for name, m in (("before", before), ("after", after)):
    d = m.get("dropped_iterations", {}).get("count", 0)
    print("dropped iterations %s: %d" % (name, d))
