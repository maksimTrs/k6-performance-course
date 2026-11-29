# What k6 v2.4.0 really ships for AI (captured 2026-11-18 on the build box)

Everything here is raw output, saved by `ai/mcp/probe_k6_mcp.py` and by the commands in
`sections/23-ai-write-tests/RUNLOG.md`. Use these files, not memory, when writing the lecture scripts.

## `k6 x`
Five subcommands: `agent`, `docs`, `explore`, `mcp`, `openapi`. None of them is inside the stock k6 binary.
The first use of each one triggers "automatic extension resolution": k6 asks Grafana's build service
(`https://ingest.k6.io/builder/api/v1`) for a custom binary that contains the subcommand and caches it under
`~/.cache/k6/builds/<id>/k6` (five binaries, 331 MB in total on the box).
- Versions resolved: mcp-k6 v0.7.0, xk6-subcommand-agent v0.2.1, xk6-docs v0.0.12, xk6-subcommand-explore
  v1.2.2, xk6-subcommand-openapi v0.1.0 (`cli-output/explore_subcommand.txt`).
- Needs internet the first time. With `K6_AUTO_EXTENSION_RESOLUTION=false`, `k6 x mcp` answers
  `unknown command "mcp" for "k6 x"`.
- We hit `429 Too Many Requests` from the build service once ("Failed to provision a k6 binary"), while ten
  agents shared the box. A retry seconds later worked. For a recording or CI, warm the cache first; the cached
  binary can also be started directly and offline:
  `K6_AUTO_EXTENSION_RESOLUTION=false ~/.cache/k6/builds/<id>/k6 x mcp`.
- Every invocation prints two `level=info` lines about resolution on stderr.

## `k6 x mcp` (mcp-k6 v0.7.0): `k6-mcp/`
The help text calls it "An experimental MCP server for k6". Transports: stdio (default) or `--transport http`
(`--addr :8080`, endpoint `/mcp`; we initialised it with curl). Server name `k6`, version reported as `dev`,
protocol `2025-06-18`.

**Tools (6)**: `tools.json` has the full schemas.

| Tool | Arguments | What it really does |
|---|---|---|
| `info` | none | `{"version":"dev","k6_version":"2.4.0","logged_in":false}` |
| `validate_script` | `script` (TEXT of the script, not a path) | Writes it to a temp file and runs it with 1 VU, 1 iteration. Real requests are sent. Returns `valid`, `exit_code`, `stdout`, `stderr`, `summary`, `issues`, `recommendations`, `next_steps` |
| `run_script` | `script`, optional `vus`, `duration` (max `5m`, enforced: "duration cannot exceed 5m0s"), `iterations` | Runs it and returns the normal text summary in `stdout` plus `success`, `exit_code` |
| `list_sections` | optional `category`, `root_slug`, `depth` (max 5), `version` | Tree of the k6 docs: 14 top sections, 1068 pages for v2.4.x; versions back to v0.47 |
| `get_documentation` | `slug`, optional `version` | One docs page as markdown |
| `search_terraform` | `term`, `root` | Needs the `terraform` binary; without it returns an error result |

**Prompts (2)**: `generate_script(description)` and `convert_playwright_script(playwright_script)`; full texts
in `prompt_generate_script.txt` and `prompt_convert_playwright_script.txt`. Both are returned with role
`assistant`. Both tell the model to save the script under `k6/scripts/`.

**Resources (1)**: `docs://k6/best_practices` (20 KB markdown, saved). No resource templates.

**Things that do not match the tool's own text** (each one is on file here):
1. `validate_script` says `"valid": true, "ready_to_run": true` for a script that throws
   `TypeError: Object has no member 'fetch'` on every iteration, and labels it a "Network connectivity issue"
   (`call_validate_bad_api.json`). Cause: k6 exits 0 when an iteration throws. A syntax error is caught
   (exit 107, `valid: false`).
2. Tool answers and shipped skills name tools that do not exist: `search`, `run`, `search_k6_docs`, `k6_info`,
   `validate_k6_script`, `run_k6_script`, `mcp_k6_search_documentation`, and `types://k6/**/*.d.ts` resources.
   The server has no search tool and no types resources.
3. The Playwright prompt gives the LCP budget (2.5 s) under the name `browser_web_vital_cls`.
4. The script argument is text only. `"@file"` is not expanded by the tools (it is by the Playwright prompt
   argument, for files inside the server's working directory).
5. `run_script` with `vus: 0` succeeds (it runs with the script's own options); `vus: 500, iterations: 1`
   fails with k6's own config error (exit 104).

## `k6 x agent` (xk6-subcommand-agent v0.2.1): `agent-init-claude-code/`
Subcommands: `init`, `list`, `skills` (`list`, `show <name>`), `status`. Targets: `claude-code`, `cline`,
`codex-cli`, `cursor`, `opencode`, `vscode-copilot`; flags `--all`, `--dry-run`, `--force`.

`k6 x agent init claude-code` in an empty git repo wrote exactly 45 files (the folder here is a full copy):
- `.mcp.json`: `{"mcpServers":{"k6":{"args":["x","mcp"],"command":"k6","type":"stdio"}}}`
- `.claude/settings.local.json`: `{"enableAllProjectMcpServers": true, "enabledMcpJsonServers": ["k6"]}`
- `.claude/skills/<11 skills>/`: 43 files, 313 KB. Skills: `k6-browser-test`, `k6-cloud-investigate-test`,
  `k6-docs`, `k6-load-test`, `k6-manage`, `k6-perf-test-website`, `k6-playwright-converter`, `k6-smoke-test`,
  `k6-test-maintenance`, `k6-test-planner`, `k6-trend-analysis`. Three are for Grafana Cloud k6
  (`k6-cloud-investigate-test`, `k6-manage`, `k6-trend-analysis`). `k6-perf-test-website` alone is 27 files,
  including script templates and shell tools.

It wrote nothing outside the project and nothing in the home directory. It does not create a `CLAUDE.md`.
A second run reports "Updated 2 file(s)" (the two JSON files are merged); `--force` rewrites all 45.
`k6 x agent status` checks only for `.mcp.json` and for a k6 binary.

Not verified (no login on the box): what Claude Code shows after it loads `.mcp.json` (`/mcp`, tool approval
prompts, slash-command names for the two prompts).

## `k6 x docs` (xk6-docs v0.0.12)
Offline docs for the installed version (`k6 x docs`, `k6 x docs http get`, `k6 x docs search <term>`,
`k6 x docs best-practices`, `k6 x docs skill [dir]`). Downloads the docs bundle on first use.

## `k6 x explore` (v1.2.2)
Lists the extension registry: 18 extensions on the day (10 official JavaScript, 5 official subcommands,
3 community). `--type`, `--tier`, `--json`, `--brief`, `--detailed`. Output in `cli-output/`.

## `k6 x openapi` (v0.1.0)
Not in the syllabus; worth one minute in 23.5. `k6 x openapi <spec> [--example] [--out file.ts]` writes a typed
TypeScript client (1,617 lines for QuickPizza, 610 for SlowShop), one async method per operation, OpenAPI 3.x
only. It sets no `name` tag and does not apply security schemes. Copy in `ai/golden/generated/`.

## mcp-grafana v2.3.0
80 tools (`grafana-mcp-tool-names.json`), 0 prompts, 6 resources, 2 resource templates. Works against the
course Grafana with `GRAFANA_URL` only (anonymous admin). Datasource UIDs on the box: `prometheus`, `loki`,
`tempo`, `pyroscope`. Query tools proven from our Python client: `list_datasources`, `query_prometheus`,
`list_prometheus_metric_names`, `query_loki_logs`, `list_loki_label_values`, `search_tempo_traces`,
`get_tempo_trace`, `list_pyroscope_profile_types`, `list_pyroscope_label_values`. `user_info` returns 401
with anonymous access.
