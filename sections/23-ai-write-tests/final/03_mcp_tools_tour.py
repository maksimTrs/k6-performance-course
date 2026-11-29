#!/usr/bin/env python3
# The tools: validate_script, run_script, docs lookup.
# We call the k6 MCP server by hand, with no AI in the loop, to see exactly
# what an assistant gets back from each tool.
#   python3 sections/23-ai-write-tests/final/03_mcp_tools_tour.py
import json
import pathlib
import sys

# --- keep
# The MCP client is 200 lines of standard-library Python in ai/mcp/mcp_client.py.
# It starts `k6 x mcp` and exchanges one JSON object per line with it.
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3] / "ai" / "mcp"))
from mcp_client import McpClient, tool_text  # noqa: E402

GOOD = """import http from 'k6/http';
import { check, sleep } from 'k6';
export default function () {
  const res = http.get('http://localhost:3333/api/quotes');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
"""
# The same script with a function that does not exist in k6.
INVENTED = GOOD.replace("http.get(", "http.fetch(")


def show(title, result):
    """Print the fields that matter from a tool answer."""
    data = json.loads(tool_text(result))
    print(f"\n== {title}")
    for key in ("valid", "success", "exit_code", "summary", "issues"):
        if key in data:
            print(f"   {key}: {json.dumps(data[key])[:200]}")
    if data.get("stderr"):
        print(f"   stderr: {data['stderr'][:160]}")
    return data


# ---
# Start the server and ask what it offers. This is the first thing every
# assistant does: tools are actions, prompts are ready-made instructions,
# resources are documents it can read.
with McpClient(["k6", "x", "mcp"]) as k6:
    print("tools:    ", [t["name"] for t in k6.list_tools()])
    print("prompts:  ", [p["name"] for p in k6.list_prompts()])
    print("resources:", [r["uri"] for r in k6.list_resources()])

    # ---
    # info: the k6 version on THIS machine. A careful assistant calls it first,
    # because the right API depends on the version.
    print("\n== info\n  ", tool_text(k6.call_tool("info")))

    # ---
    # validate_script takes the script TEXT, not a file name, and runs it once
    # with 1 VU and 1 iteration. It really sends the request: point it at a local target.
    show("validate_script (good script)", k6.call_tool("validate_script", {"script": GOOD}))

    # ---
    # The trap. This script calls http.fetch, which does not exist. k6 logs a TypeError
    # and still exits with code 0, so the tool answers valid: true.
    # The truth is in stderr. Tell your assistant to read stderr, in your project rules.
    bad = show("validate_script (invented API)", k6.call_tool("validate_script", {"script": INVENTED}))
    assert bad["valid"] is True and "TypeError" in bad["stderr"], "the tool's behaviour changed: update the lesson"

    # ---
    # run_script is a real load test with limits: vus, duration (5 minutes at most)
    # or iterations. The answer is the same text summary you see in a terminal.
    run = show("run_script (2 VUs, 3 s)", k6.call_tool("run_script", {"script": GOOD, "vus": 2, "duration": "3s"}))
    print("   " + [line for line in run["stdout"].splitlines() if "http_reqs" in line][0].strip())

    # ---
    # Docs lookup is two tools: list_sections gives the tree of pages,
    # get_documentation returns one page as markdown, for the installed version.
    # This is how the assistant checks an API instead of remembering it.
    tree = json.loads(tool_text(k6.call_tool("list_sections", {"root_slug": "using-k6", "depth": 1})))
    print(f"\n== list_sections: docs {tree['version']}, {tree['total']} pages in total")
    page = json.loads(tool_text(k6.call_tool("get_documentation", {"slug": "using-k6/thresholds"})))
    print(f"== get_documentation: '{page['section']['title']}', {len(page['content'])} characters of markdown")
