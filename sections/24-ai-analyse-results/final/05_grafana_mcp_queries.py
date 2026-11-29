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
    tools = sorted(t["name"] for t in grafana.list_tools())
    query_tools = [t for t in tools if t.startswith(("query_", "search_tempo", "get_tempo", "list_datasources"))]
    print(f"{len(tools)} tools; the ones this lesson uses: {query_tools}")

    # ---
    # Every query tool needs a datasource UID, so the first call is always list_datasources.
    # A model that guesses the UID gets an error; a model that lists first gets it right.
    sources = {d["type"]: d["uid"] for d in call(grafana, "list_datasources", {})["datasources"]}
    print(f"datasources: {sources}")

    # ---
    # Prometheus: the load test's own numbers, filtered by the testid tag we set with --tag.
    # This is the p95 per endpoint, computed by Prometheus from the histogram k6 sent over OTLP.
    expr = ('histogram_quantile(0.95, sum by (le, name) '
            f'(rate(k6_http_req_duration_milliseconds_bucket{{testid="{TESTID}"}}[1m])))')
    data = call(grafana, "query_prometheus", {"datasourceUid": sources["prometheus"], "expr": expr,
                                               "queryType": "instant", "endTime": END})
    print("\nPrometheus, k6 p95 by endpoint (ms):")
    for series in sorted(data["data"], key=lambda s: -float(s["value"][1])):
        print(f"  {float(series['value'][1]):9.1f}  {series['metric']['name']}")

    # ---
    # Prometheus again, but now the SERVER's view: how long do the shop's own outbound
    # calls take? The k6 summary cannot answer this. It is why we want the AI to have eyes.
    expr = ('histogram_quantile(0.95, sum by (le, server_address) '
            '(rate(http_client_request_duration_seconds_bucket{service_name="slowshop"}[1m])))')
    data = call(grafana, "query_prometheus", {"datasourceUid": sources["prometheus"], "expr": expr,
                                               "queryType": "instant", "endTime": END})
    print("\nPrometheus, SlowShop outbound calls p95 (s):")
    for series in data["data"]:
        print(f"  {float(series['value'][1]):9.3f}  -> {series['metric'].get('server_address')}")

    # ---
    # Loki: log lines from the app during the run window. Always give a time range
    # and a small limit. A model that asks for "all logs" fills its context with noise.
    logs = call(grafana, "query_loki_logs", {"datasourceUid": sources["loki"],
                                              "logql": '{service_name="slowshop"} | detected_level=~"warn|error"',
                                              "startRfc3339": START, "endRfc3339": END, "limit": 3})
    print(f"\nLoki, warn/error lines from slowshop between {START} and {END}:")
    for entry in (logs or {}).get("data", []):
        print(f"  {entry['line'][:150]}")

    # ---
    # Tempo: traces slower than 2 seconds in the window, with TraceQL.
    # A trace id is the strongest evidence there is: anyone can open it and check.
    found = call(grafana, "search_tempo_traces", {"datasourceUid": sources["tempo"],
                                                   "query": '{ resource.service.name = "slowshop" && duration > 2s }',
                                                   "start": START, "end": END, "limit": 3})
    print("\nTempo, traces over 2 s:")
    for trace in (found or {}).get("traces", []):
        print(f"  {trace['durationMs']:6} ms  {trace['rootTraceName']}  trace {trace['traceID']}")

# ---
# Four data sources, four tools, and every answer came with something a person can open.
# Next lesson: put these calls in an order that proves or disproves a cause.
print("\nTool names used: list_datasources, query_prometheus, query_loki_logs, search_tempo_traces")
