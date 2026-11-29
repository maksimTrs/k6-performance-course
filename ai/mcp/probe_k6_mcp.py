#!/usr/bin/env python3
"""Ask the k6 MCP server what it really offers and save every answer.

Run on a machine with k6 v2.4+:   python3 probe_k6_mcp.py ../reference/k6-mcp
The saved files are the course's source of truth for lesson 23.2 to 23.4 and 23.7:
nothing in the lectures about tools or prompts comes from memory.
"""
import json
import pathlib
import sys

from mcp_client import McpClient, McpError, tool_text

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "../reference/k6-mcp")
OUT.mkdir(parents=True, exist_ok=True)

GOOD = """import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = { vus: 2, duration: '5s', thresholds: { http_req_failed: ['rate<0.01'] } };

export default function () {
  const res = http.get('http://localhost:3333/api/quotes');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
"""
BAD = GOOD.replace("http.get(", "http.fetch(")          # no such function
BROKEN = GOOD.replace("export default function () {", "export default function () {{")  # syntax error

PLAYWRIGHT = """import { test, expect } from '@playwright/test';

test('order a pizza', async ({ page }) => {
  await page.goto('http://localhost:3333/');
  await page.getByRole('button', { name: 'Pizza, Please!' }).click();
  await expect(page.getByRole('heading', { name: 'Our recommendation:' })).toBeVisible();
});
"""


def save(name, obj):
    path = OUT / name
    if isinstance(obj, str):
        path.write_text(obj, encoding="utf-8")
    else:
        path.write_text(json.dumps(obj, indent=2) + "\n", encoding="utf-8")
    print(f"saved {path}  ({path.stat().st_size} bytes)")


def call(c, label, tool, args, timeout=180):
    try:
        res = c.call_tool(tool, args, timeout=timeout)
    except McpError as e:
        res = {"client_error": str(e)}
    save(f"call_{label}.json", res)
    text = tool_text(res) if "content" in res else json.dumps(res)
    print(f"-- {tool} [{label}] isError={res.get('isError', False)}  {text[:300]!r}")
    return res


with McpClient(["k6", "x", "mcp"], trace=open(OUT / "wire_trace.log", "w")) as c:
    save("server_info.json", c.server_info)
    tools = c.list_tools()
    save("tools.json", tools)
    prompts = c.list_prompts()
    save("prompts.json", prompts)
    resources = c.list_resources()
    save("resources.json", resources)
    try:
        save("resource_templates.json", c.list_resource_templates())
    except McpError as e:
        save("resource_templates.json", {"error": str(e)})

    print("TOOLS:", [t["name"] for t in tools])
    print("PROMPTS:", [(p["name"], [a["name"] for a in p.get("arguments", [])]) for p in prompts])
    print("RESOURCES:", [(r["uri"], r.get("name")) for r in resources])

    call(c, "info", "info", {})
    call(c, "validate_good", "validate_script", {"script": GOOD})
    call(c, "validate_bad_api", "validate_script", {"script": BAD})
    call(c, "validate_syntax_error", "validate_script", {"script": BROKEN})
    call(c, "run_script", "run_script", {"script": GOOD, "vus": 2, "duration": "5s"})
    call(c, "list_sections", "list_sections", {})
    call(c, "list_sections_depth1", "list_sections", {"depth": 1})
    call(c, "get_documentation", "get_documentation", {"slug": "using-k6/thresholds"})
    call(c, "search_terraform", "search_terraform", {"term": "k6"})

    for r in resources:
        try:
            body = c.read_resource(r["uri"])
            text = "\n".join(p.get("text", "") for p in body.get("contents", []))
            save("resource_" + r["uri"].replace("://", "_").replace("/", "_") + ".md", text)
        except McpError as e:
            print("resource read failed", r["uri"], e)

    for name, args in (("generate_script", {"description": "A smoke test for the QuickPizza API at http://localhost:3333: GET /api/quotes and POST /api/pizza with a token."}),
                       ("convert_playwright_script", {"playwright_script": PLAYWRIGHT})):
        try:
            res = c.get_prompt(name, args)
        except McpError as e:
            # Argument names differ between versions: show what the server wants.
            print(f"prompt {name} failed with {args.keys()}: {e}")
            spec = next(p for p in prompts if p["name"] == name)
            args = {a["name"]: next(iter(args.values())) for a in spec.get("arguments", [])}
            res = c.get_prompt(name, args)
        save(f"prompt_{name}.json", res)
        text = "\n\n".join(f"--- role: {m['role']}\n{m['content'].get('text', '')}" for m in res.get("messages", []))
        save(f"prompt_{name}.txt", text)

    save("server_stderr.log", "\n".join(c.stderr_lines) + "\n")
