#!/usr/bin/env python3
# Root-cause hypotheses, then verifying them.
# The workflow an assistant should follow, replayed without a model:
# hypothesis -> the one query that could prove it wrong -> confirm or reject.
#   python3 sections/24-ai-analyse-results/final/06_root_cause_replay.py ai/analysis/runs/candidate
import json
import pathlib
import sys

# --- keep
# Setup as in the Grafana MCP lesson. Every tool call is saved to investigation.json with an id,
# so the conclusion can cite "E3" and anyone can rerun E3.
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "mcp"))
from mcp_client import connect, tool_text  # noqa: E402

run_dir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "ai/analysis/runs/candidate")
meta = json.loads((run_dir / "metadata.json").read_text())
START, END = meta["started_at"], meta["ended_at"]
evidence = []


def ask(grafana, tool, args, note):
    result = grafana.call_tool(tool, args)
    text = tool_text(result)
    evidence.append({"id": f"E{len(evidence) + 1}", "tool": tool, "args": args, "note": note,
                     "result_excerpt": text[:600]})
    return json.loads(text) if text.lstrip().startswith(("{", "[")) else text


def prom(grafana, expr, note):
    data = ask(grafana, "query_prometheus", {"datasourceUid": "prometheus", "expr": expr,
                                              "queryType": "instant", "endTime": END}, note)
    return [(s["metric"], float(s["value"][1])) for s in data["data"] if s["value"][1] != "NaN"]


with connect("grafana") as grafana:
    # ---
    # The symptom comes from the results pack: recommendations is slow, everything else is fine.
    # Write the hypotheses down BEFORE querying. Three plausible ones for "one endpoint is slow".
    print("Symptom: GET /api/products/{id}/recommendations p95 is about 3 s; other endpoints are fast.\n")

    # ---
    # H1: the database connection pool is exhausted. If true, requests wait for a connection,
    # so the pool's "pending" gauge is above zero during the run. One query can reject it.
    pending = prom(grafana, f'max(max_over_time(hikaricp_connections_pending{{service_name="slowshop"}}[2m]))',
                   "H1: connections waiting for the pool")
    h1 = pending and pending[0][1] > 0
    print(f"H1 pool exhaustion: max pending connections = {pending[0][1] if pending else 'no data'}"
          f"  -> {'CONFIRMED' if h1 else 'REJECTED'} ({evidence[-1]['id']})")

    # ---
    # H2: the whole application is slow (CPU, garbage collection). If true, EVERY route
    # is slow on the server side, not one. Compare server-side p95 per route.
    routes = prom(grafana, 'histogram_quantile(0.95, sum by (le, http_route) (rate('
                           'http_server_request_duration_seconds_bucket{service_name="slowshop",http_route=~"/api/.*"}[1m])))',
                  "H2: server-side p95 per route")
    slow = sorted(((v, m["http_route"]) for m, v in routes if v > 1.0), reverse=True)
    h2 = len(slow) > 1
    print(f"H2 whole app slow: {len(slow)} of {len(routes)} routes over 1 s: {[r for _, r in slow]}"
          f"  -> {'CONFIRMED' if h2 else 'REJECTED'} ({evidence[-1]['id']})")

    # ---
    # H3: a downstream call is slow. If true, the app's outbound HTTP p95 is close to the
    # endpoint's own p95, and a trace shows one client span holding almost all the time.
    outbound = prom(grafana, 'histogram_quantile(0.95, sum by (le, server_address) (rate('
                             'http_client_request_duration_seconds_bucket{service_name="slowshop"}[1m])))',
                    "H3: outbound call p95 by target")
    print(f"H3 slow downstream: outbound p95 = {[(m.get('server_address'), round(v, 2)) for m, v in outbound]} s ({evidence[-1]['id']})")

    # ---
    # The trace is the confirmation. Find one slow trace, fetch it, and read which
    # span the time is in. We keep the trace id: it is the citation.
    found = ask(grafana, "search_tempo_traces", {"datasourceUid": "tempo", "limit": 1, "start": START, "end": END,
                "query": '{ resource.service.name = "slowshop" && name =~ ".*recommendations.*" && duration > 2s }'},
                "H3: one slow recommendations trace")
    trace = found["traces"][0]
    detail = ask(grafana, "get_tempo_trace", {"datasourceUid": "tempo", "trace_id": trace["traceID"],
                                               "start": START, "end": END}, "H3: span breakdown of that trace")
    text = detail if isinstance(detail, str) else json.dumps(detail)
    supplier_in_trace = "supplier" in text
    print(f"   trace {trace['traceID']} took {trace['durationMs']} ms; mentions the supplier host: {supplier_in_trace} ({evidence[-1]['id']})")

    # ---
    # One more independent source: the application log in the same window.
    logs = ask(grafana, "query_loki_logs", {"datasourceUid": "loki", "limit": 2, "startRfc3339": START, "endRfc3339": END,
                                             "logql": '{service_name="slowshop"} |= "upplier"'}, "H3: log lines about the supplier")
    lines = [e["line"][:120] for e in logs.get("data", [])] if isinstance(logs, dict) else []
    print(f"   log: {lines[:1]} ({evidence[-1]['id']})")
    h3 = bool(outbound) and max(v for _, v in outbound) > 1.0 and supplier_in_trace
    print(f"H3 slow downstream  -> {'CONFIRMED' if h3 else 'NOT CONFIRMED'}")

# ---
# The conclusion cites evidence ids, and says what was ruled out. A human signs it:
# the queries prove the time is in the supplier call; they do not decide the fix
# (a timeout, a cache, a fallback), which is a design decision.
conclusion = {
    "symptom": "GET /api/products/{id}/recommendations p95 about 3 s",
    "rejected": [{"hypothesis": "connection pool exhausted", "evidence": ["E1"], "rejected": not h1},
                 {"hypothesis": "whole application slow", "evidence": ["E2"], "rejected": not h2}],
    "confirmed": {"hypothesis": "the call to the supplier service is slow", "evidence": ["E3", "E4", "E5", "E6"], "confirmed": h3},
    "trace_id": trace["traceID"],
    "needs_human": "choose the fix: timeout and fallback, cache, or talk to the supplier's owner",
}
(run_dir / "investigation.json").write_text(json.dumps({"conclusion": conclusion, "evidence": evidence}, indent=1) + "\n")
print(f"\nsaved {run_dir / 'investigation.json'} with {len(evidence)} tool calls")
sys.exit(0 if h3 and not h1 and not h2 else 1)
