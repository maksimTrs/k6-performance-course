#!/usr/bin/env python3
"""A small MCP client over stdio, standard library only.

MCP (Model Context Protocol) over stdio is JSON-RPC 2.0, one JSON object per
line: we write requests to the server's stdin and read replies from its stdout.
This file is the whole protocol the course needs, so you can see that an
"AI tool" is just a process that answers JSON.

Use as a library:
    from mcp_client import McpClient
    with McpClient(["k6", "x", "mcp"]) as c:
        print(c.list_tools())

Use from the shell:
    python3 mcp_client.py --server k6 list
    python3 mcp_client.py --server k6 call info
    python3 mcp_client.py --server k6 call validate_script script=@smoke.js
    python3 mcp_client.py --server k6 prompt generate_script description="smoke test for /api/pizza"
    python3 mcp_client.py --server grafana call list_datasources
    python3 mcp_client.py --cmd "some-server --flag" list
"""
import argparse
import json
import os
import queue
import shlex
import subprocess
import sys
import threading

PROTOCOL_VERSION = "2025-06-18"

# Named servers used in the course. Environment decides where Grafana lives.
SERVERS = {
    "k6": lambda: (["k6", "x", "mcp"], {}),
    "grafana": lambda: (
        [os.environ.get("MCP_GRAFANA_BIN", "mcp-grafana")],
        {
            "GRAFANA_URL": os.environ.get("GRAFANA_URL", "http://localhost:3000"),
            # Anonymous-admin Grafana needs no token. A real one goes in the
            # environment (GRAFANA_SERVICE_ACCOUNT_TOKEN), never in a file.
        },
    ),
}


class McpError(RuntimeError):
    pass


class McpClient:
    def __init__(self, cmd, env=None, timeout=120, cwd=None, trace=None):
        self.cmd = cmd
        self.timeout = timeout
        self.trace = trace  # file object: every frame sent/received is logged
        full_env = dict(os.environ)
        full_env.update(env or {})
        self.proc = subprocess.Popen(
            cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.PIPE, env=full_env, cwd=cwd, text=True, bufsize=1,
        )
        self._id = 0
        self._q = queue.Queue()
        self.stderr_lines = []
        threading.Thread(target=self._read_stdout, daemon=True).start()
        threading.Thread(target=self._read_stderr, daemon=True).start()
        self.server_info = self._initialize()

    # -- plumbing ---------------------------------------------------------
    def _read_stdout(self):
        for line in self.proc.stdout:
            line = line.strip()
            if not line:
                continue
            try:
                self._q.put(json.loads(line))
            except json.JSONDecodeError:
                # A server must only print JSON-RPC on stdout. Anything else
                # is a bug on its side; keep it so we can show it.
                self.stderr_lines.append("[stdout, not JSON] " + line)
        self._q.put(None)

    def _read_stderr(self):
        for line in self.proc.stderr:
            self.stderr_lines.append(line.rstrip())

    def _send(self, obj):
        if self.trace:
            self.trace.write(">> " + json.dumps(obj) + "\n")
        self.proc.stdin.write(json.dumps(obj) + "\n")
        self.proc.stdin.flush()

    def notify(self, method, params=None):
        msg = {"jsonrpc": "2.0", "method": method}
        if params is not None:
            msg["params"] = params
        self._send(msg)

    def request(self, method, params=None, timeout=None):
        self._id += 1
        rid = self._id
        msg = {"jsonrpc": "2.0", "id": rid, "method": method}
        if params is not None:
            msg["params"] = params
        self._send(msg)
        while True:
            try:
                reply = self._q.get(timeout=timeout or self.timeout)
            except queue.Empty:
                raise McpError(f"timeout waiting for {method}")
            if reply is None:
                raise McpError(
                    f"server exited during {method}: " + "\n".join(self.stderr_lines[-5:]))
            if self.trace:
                self.trace.write("<< " + json.dumps(reply)[:4000] + "\n")
            if reply.get("id") != rid:
                # Notifications (progress, logs) and server->client requests.
                if "id" in reply and "method" in reply:
                    self._send({"jsonrpc": "2.0", "id": reply["id"],
                                "error": {"code": -32601, "message": "not supported by this client"}})
                continue
            if "error" in reply:
                raise McpError(f"{method}: {reply['error']}")
            return reply.get("result", {})

    def _initialize(self):
        result = self.request("initialize", {
            "protocolVersion": PROTOCOL_VERSION,
            "capabilities": {},
            "clientInfo": {"name": "k6-course-mcp-client", "version": "1.0"},
        })
        self.notify("notifications/initialized")
        return result

    # -- the calls an assistant makes --------------------------------------
    def _list(self, method, key):
        items, cursor = [], None
        while True:
            res = self.request(method, {"cursor": cursor} if cursor else {})
            items.extend(res.get(key, []))
            cursor = res.get("nextCursor")
            if not cursor:
                return items

    def list_tools(self):
        return self._list("tools/list", "tools")

    def list_prompts(self):
        return self._list("prompts/list", "prompts")

    def list_resources(self):
        return self._list("resources/list", "resources")

    def list_resource_templates(self):
        return self._list("resources/templates/list", "resourceTemplates")

    def call_tool(self, name, arguments=None, timeout=None):
        return self.request("tools/call", {"name": name, "arguments": arguments or {}}, timeout)

    def get_prompt(self, name, arguments=None):
        return self.request("prompts/get", {"name": name, "arguments": arguments or {}})

    def read_resource(self, uri):
        return self.request("resources/read", {"uri": uri})

    def close(self):
        try:
            self.proc.stdin.close()
            self.proc.wait(timeout=5)
        except Exception:
            self.proc.kill()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()


def tool_text(result):
    """Join the text parts of a tools/call result."""
    return "\n".join(c.get("text", "") for c in result.get("content", []) if c.get("type") == "text")


def connect(server=None, cmd=None, **kw):
    if cmd:
        return McpClient(shlex.split(cmd), **kw)
    argv, env = SERVERS[server]()
    return McpClient(argv, env=env, **kw)


def _parse_kv(pairs):
    """key=value -> dict. value '@file' reads the file; JSON values are parsed."""
    out = {}
    for p in pairs:
        k, _, v = p.partition("=")
        if v.startswith("@"):
            with open(v[1:], encoding="utf-8") as f:
                v = f.read()
        else:
            try:
                v = json.loads(v)
            except json.JSONDecodeError:
                pass
        out[k] = v
    return out


def main():
    ap = argparse.ArgumentParser(description="Talk MCP to a server over stdio")
    ap.add_argument("--server", choices=sorted(SERVERS), default="k6")
    ap.add_argument("--cmd", help="full server command instead of --server")
    ap.add_argument("--timeout", type=int, default=180)
    ap.add_argument("--json", action="store_true", help="print raw JSON results")
    ap.add_argument("action", choices=["info", "list", "call", "prompt", "read"])
    ap.add_argument("name", nargs="?")
    ap.add_argument("args", nargs="*", help="key=value arguments")
    a = ap.parse_args()

    with connect(a.server, a.cmd, timeout=a.timeout) as c:
        if a.action == "info":
            print(json.dumps(c.server_info, indent=2))
        elif a.action == "list":
            for kind, items in (("tools", c.list_tools()), ("prompts", _safe(c.list_prompts)),
                                ("resources", _safe(c.list_resources)),
                                ("resource templates", _safe(c.list_resource_templates))):
                print(f"== {kind} ({len(items)})")
                for it in items:
                    label = it.get("name") or it.get("uri") or it.get("uriTemplate")
                    desc = " ".join((it.get("description") or "").split())
                    print(f"  {label:34} {desc[:90]}")
        elif a.action == "call":
            res = c.call_tool(a.name, _parse_kv(a.args))
            print(json.dumps(res, indent=2) if a.json else tool_text(res))
            if res.get("isError"):
                sys.exit(1)
        elif a.action == "prompt":
            res = c.get_prompt(a.name, _parse_kv(a.args))
            if a.json:
                print(json.dumps(res, indent=2))
            else:
                for m in res.get("messages", []):
                    print(f"--- role: {m.get('role')}")
                    print(m.get("content", {}).get("text", ""))
        elif a.action == "read":
            res = c.read_resource(a.name)
            for part in res.get("contents", []):
                print(part.get("text", ""))


def _safe(fn):
    try:
        return fn()
    except McpError:
        return []  # the server does not offer this kind of thing


if __name__ == "__main__":
    main()
