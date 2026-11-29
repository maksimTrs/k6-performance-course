#!/usr/bin/env python3
# Giving the AI eyes: the Grafana MCP server over Prometheus, Loki, Tempo.
# We make the same tool calls an assistant would make, by hand, so you can see what it sees.
#   export MCP_GRAFANA_BIN=~/bin/mcp-grafana GRAFANA_URL=http://localhost:3000
#   python3 sections/24-ai-analyse-results/final/05_grafana_mcp_queries.py ai/analysis/runs/candidate
import json
import pathlib
import sys

# --- keep
# Same stdlib MCP client as in the section on AI writing tests. connect("grafana") starts the mcp-grafana binary
# with GRAFANA_URL set. The run folder gives us the test id and the time window.
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "mcp"))
from mcp_client import connect, tool_text  # noqa: E402

run_dir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "ai/analysis/runs/candidate")
meta = json.loads((run_dir / "metadata.json").read_text())
TESTID, START, END = meta["testid"], meta["started_at"], meta["ended_at"]


def call(grafana, tool, args):
    """Call one tool, print one line, return the parsed JSON (or the text)."""
    result = grafana.call_tool(tool, args)
    text = tool_text(result)
    if result.get("isError"):
        print(f"  {tool}: ERROR {text[:200]}")
        return None
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return text


with connect("grafana") as grafana:
    # ---
    # First, what can the assistant do? Around 80 tools. Most of them write things
    # (dashboards, alerts, incidents). For analysis we need the read-only query tools.


    # ---
    # Every query tool needs a datasource UID, so the first call is always list_datasources.
    # A model that guesses the UID gets an error; a model that lists first gets it right.


    # ---
    # Prometheus: the load test's own numbers, filtered by the testid tag we set with --tag.
    # This is the p95 per endpoint, computed by Prometheus from the histogram k6 sent over OTLP.


    # ---
    # Prometheus again, but now the SERVER's view: how long do the shop's own outbound
    # calls take? The k6 summary cannot answer this. It is why we want the AI to have eyes.


    # ---
    # Loki: log lines from the app during the run window. Always give a time range
    # and a small limit. A model that asks for "all logs" fills its context with noise.


    # ---
    # Tempo: traces slower than 2 seconds in the window, with TraceQL.
    # A trace id is the strongest evidence there is: anyone can open it and check.


# ---
# Four data sources, four tools, and every answer came with something a person can open.
# Next lesson: put these calls in an order that proves or disproves a cause.
