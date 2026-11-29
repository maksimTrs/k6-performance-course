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


    # ---
    # H1: the database connection pool is exhausted. If true, requests wait for a connection,
    # so the pool's "pending" gauge is above zero during the run. One query can reject it.


    # ---
    # H2: the whole application is slow (CPU, garbage collection). If true, EVERY route
    # is slow on the server side, not one. Compare server-side p95 per route.


    # ---
    # H3: a downstream call is slow. If true, the app's outbound HTTP p95 is close to the
    # endpoint's own p95, and a trace shows one client span holding almost all the time.


    # ---
    # The trace is the confirmation. Find one slow trace, fetch it, and read which
    # span the time is in. We keep the trace id: it is the citation.


    # ---
    # One more independent source: the application log in the same window.


# ---
# The conclusion cites evidence ids, and says what was ruled out. A human signs it:
# the queries prove the time is in the supplier call; they do not decide the fix
# (a timeout, a cache, a fallback), which is a design decision.
