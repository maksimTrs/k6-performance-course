#!/usr/bin/env bash
# Runs one filled library prompt in Claude Code headless mode, in the lab folder, and keeps the full transcript.
#   tests/run_prompt_test.sh T05_p3.2_traffic_queries "Write"            (further arguments: allowed tools)
# Lines "@@FILE <path>" in the prompt are replaced by the file's content (paths relative to the lab folder).
set -u
NAME=$1; shift; TOOLS=("$@"); [ ${#TOOLS[@]} -eq 0 ] && TOOLS=(Read)
LAB=${LAB:-$HOME/k6c/s28lab}
cd "$LAB" || exit 1
mkdir -p results
python3 - "$LAB/tests/$NAME.txt" > "results/$NAME.prompt.txt" <<'PY'
import sys, pathlib
for line in pathlib.Path(sys.argv[1]).read_text().splitlines():
    if line.startswith("@@FILE "):
        sys.stdout.write(pathlib.Path(line[7:].strip()).read_text())
    else:
        print(line)
PY
export ENABLE_CLAUDEAI_MCP_SERVERS=false DISABLE_AUTOUPDATER=1
start=$(date +%s)
timeout 900 claude -p "$(cat results/$NAME.prompt.txt)" \
  --mcp-config .mcp.json --strict-mcp-config \
  --allowedTools "${TOOLS[@]}" \
  --output-format stream-json --verbose > "results/$NAME.jsonl" 2> "results/$NAME.stderr"
rc=$?
python3 - "results/$NAME.jsonl" > "results/$NAME.md" <<'PY'
import json, sys
calls, final = [], ""
for line in open(sys.argv[1]):
    try: e = json.loads(line)
    except Exception: continue
    if e.get("type") == "assistant":
        for c in e["message"].get("content", []):
            if c.get("type") == "tool_use":
                calls.append(f"- {c['name']} {json.dumps(c.get('input'))[:300]}")
            elif c.get("type") == "text" and c.get("text", "").strip():
                calls.append("  [text] " + c["text"].strip()[:1500].replace("\n", "\n    "))
    if e.get("type") == "result":
        final = e.get("result", "")
        meta = {k: e.get(k) for k in ("num_turns", "duration_ms", "is_error")}
print("## Transcript (tool calls and text)\n" + ("\n".join(calls) or "(none)"))
print("\n## Final answer\n" + final)
try: print("\n## Meta\n" + json.dumps(meta))
except NameError: pass
PY
echo "$NAME exit=$rc seconds=$(( $(date +%s) - start ))"
