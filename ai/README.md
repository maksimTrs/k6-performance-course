# ai/: shared material for Sections 23 and 24

Nothing in this folder needs an API key to run. No model was called while building it.

| Folder | What | Used by |
|---|---|---|
| `mcp/mcp_client.py` | MCP client over stdio, standard library only (also a CLI: `info`, `list`, `call`, `prompt`, `read`) | 23.3, 24.5, 24.6 |
| `mcp/probe_k6_mcp.py` | Asks the k6 MCP server for everything and saves it | builds `reference/k6-mcp/` |
| `reference/` | Ground truth captured on k6 v2.4.0: see `reference/README.md` | 23.2 to 23.4, 23.7 |
| `prompts/` | The prompts typed into Claude Code, one per lesson | 23.4 to 23.9, 24.6 |
| `samples/` | Inputs we made: a HAR recorder and its HAR, a Postman collection, a Playwright spec, SlowShop's OpenAPI | 23.5 to 23.7 |
| `golden/` | Extra golden answers: SlowShop OpenAPI suite, `k6 x openapi` client demo, framework-style test | 23.5, 23.9 |
| `analysis/` | `run_test.sh`, the k6 test, `packlib.py` (evidence check), `llm.py` (fake or Anthropic), `findings.schema.json`, `recorded/` (hand-written replies), `runs/` (two real runs and everything derived from them) | Section 24 |

```bash
python3 ai/mcp/mcp_client.py --server k6 list                       # what `k6 x mcp` offers
python3 ai/mcp/mcp_client.py --server k6 call info
python3 ai/mcp/mcp_client.py --server k6 call validate_script script=@some.js
python3 ai/mcp/mcp_client.py --server k6 prompt generate_script description="smoke test for /api/quotes"
MCP_GRAFANA_BIN=~/bin/mcp-grafana python3 ai/mcp/mcp_client.py --server grafana call list_datasources
AI_PROVIDER=fake python3 sections/24-ai-analyse-results/final/03_analyse_run.py ai/analysis/runs/candidate
```

Live model: `pip install anthropic`, `export ANTHROPIC_API_KEY=...` in your shell (never in a file), add `--live`.
Model id `claude-opus-5-5`, override with `AI_MODEL`.
