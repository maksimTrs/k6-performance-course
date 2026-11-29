# Section 23: AI to write tests

The assistant on camera is Claude Code. No model was run on the build box (no key, no login): every tool,
prompt and file below was verified up to the model boundary, and every script is a golden answer written and
run by us. Paths are from the repo root. `K6=k6 v2.4.0`.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 23.1 | What AI is good and bad at in performance testing | theory | (none; draws on `final/10_review_checklist.md` and `ai/reference/README.md`) | | A two-column list: drafts, conversions, docs lookup, summaries / load shape, test data, pass-fail, causes |
| 23.2 | `k6 x agent init` and the k6 MCP server | install | `final/02_agent_init_and_mcp.install.md` | each `## cmd:` | `k6 x` lists 5 subcommands; init writes 45 files; `.mcp.json` starts `k6 x mcp`; status flips to `[+] Claude Code` |
| 23.3 | The tools: validate_script, run_script, docs lookup | code | `final/03_mcp_tools_tour.py` | `python3 sections/23-ai-write-tests/final/03_mcp_tools_tour.py` | 6 tools, 2 prompts, 1 resource; `valid: true` for a script with a TypeError; docs v2.4.x, 1068 pages |
| 23.4 | Prompt to script: the generate_script prompt | demo | `final/04_prompt_to_script.js` (prompt: `ai/prompts/04_prompt_to_script.md`) | `k6 run sections/23-ai-write-tests/final/04_prompt_to_script.js` | 5 iterations/s held, 0 dropped, 4 thresholds green |
| 23.5 | From an OpenAPI file to a full test suite | demo | `final/05_openapi_suite.js` (also `ai/golden/05_openapi_suite_slowshop.js`, `ai/golden/05_generated_client_demo.ts`) | `k6 run sections/23-ai-write-tests/final/05_openapi_suite.js` | 21 named checks incl. 401 and 404 cases; per-scenario thresholds |
| 23.6 | From a HAR or a Postman collection to k6 | demo | `final/06_har_to_k6.js`, `final/06_postman_to_k6.js` (inputs in `ai/samples/`) | `k6 run sections/23-ai-write-tests/final/06_har_to_k6.js` ; `k6 run .../06_postman_to_k6.js` | Recorded token and id replaced by live ones; pm.test names as checks |
| 23.7 | Playwright test to k6 browser test | demo | `final/07_playwright_to_k6_browser.js` (input `ai/samples/order-pizza.spec.ts`) | `K6_BROWSER_HEADLESS=true k6 run sections/23-ai-write-tests/final/07_playwright_to_k6_browser.js` | LCP, CLS, INP thresholds green over 2 iterations |
| 23.8 | k6 Studio autocorrelation with Grafana Assistant | demo, needs-owner-account | `final/08_studio_autocorrelation.md` | (owner records, signed in to Grafana Cloud) | Replay fails, autocorrelation proposes rules, replay passes |
| 23.9 | Skills and project rules so the AI follows your framework | code | `final/09_install_rules.sh` + `final/09_project_rules/` (golden: `ai/golden/framework/`) | `bash sections/23-ai-write-tests/final/09_install_rules.sh` | `CLAUDE.md` and one skill installed; a framework-style test with no URL, no sleep, no VUs |
| 23.10 | Reviewing AI scripts: the eight mistakes | code | `final/10_review_checklist.md` + `final/10_mistakes/m1..m8_*_{flawed,fixed}.js` | `k6 run sections/23-ai-write-tests/final/10_mistakes/m6_cannot_fail_flawed.js; echo $?` | Six of eight flawed scripts exit 0; each fix turns the flaw into a visible failure or number |
| A | Assignment: generate, review, fix | assignment | `assignments/brief.md`, `assignments/ai_generated_ratings_test.js`, `assignments/solution/` | `k6 run --secret-source=mock=qp_new_user_password=assignment-pass-1 sections/23-ai-write-tests/assignments/solution/fixed.js` | 30 iterations/s, 5 thresholds green |

Count: theory 1, install 1, code 3, demo 5 (one of them needs-owner-account), plus the assignment.

Supporting material in `ai/`: `mcp/mcp_client.py` (stdlib MCP client), `mcp/probe_k6_mcp.py`, `reference/`
(everything the k6 MCP server and `k6 x agent init` returned), `prompts/`, `samples/`, `golden/`.
