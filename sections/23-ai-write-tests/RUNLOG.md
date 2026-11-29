# Section 23 run log

Build box, 2026-11-18, `k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64)`, QuickPizza on 3333, SlowShop on
8081, scratch dir `~/k6c/a10/`. Output is trimmed, not edited. No model was run: the box has no key and no login.
One command reruns everything: `bash ai/verify_sections_23_24.sh` (its output is at the end of this file).

## 23.2 `k6 x`, `k6 x agent init`

```text
$ k6 x
Available Commands:
  agent       Bootstrap an AI-assisted k6 testing workflow in any editor
  docs        CLI k6 docs for AI agents and users
  explore     Explore k6 extensions for Automatic Resolution
  mcp         An MCP server for k6 for AI agents
  openapi     Convert OpenAPI specs into k6 client libs

$ k6 x mcp --help          (first use)
level=info msg="Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="subcommand:mcp"
level=info msg="Downloading custom k6 binary" artifact_id=045b8d9e... deps="map[k6:v2.4.0 subcommand:mcp:v0.7.0]"
level=info msg="Custom k6 binary ready" ... path=/home/ubuntu/.cache/k6/builds/045b8d9e.../k6
An experimental MCP server for k6.
Flags:
      --addr string        HTTP address to listen on (default ":8080")
      --endpoint string    Endpoint path for HTTP transport (default "/mcp")
      --preload            Download all documentation bundles at startup
      --stateless          Run in stateless mode (no session tracking)
      --transport string   Transport mode: stdio or http (default "stdio")

$ k6 x explore --type subcommand
MODULE                                     LATEST   TYPE  TIER  DESCRIPTION
github.com/grafana/mcp-k6                  v0.7.0   sub   off   An MCP server for k6 for AI agents
github.com/grafana/xk6-docs                v0.0.12  sub   off   CLI k6 docs for AI agents and users
github.com/grafana/xk6-subcommand-agent    v0.2.1   sub   off   Bootstrap an AI-assisted k6 testing workflow in any ...
github.com/grafana/xk6-subcommand-explore  v1.2.2   sub   off   Explore k6 extensions for Automatic Resolution
github.com/grafana/xk6-subcommand-openapi  v0.1.0   sub   off   Convert OpenAPI specs into k6 client libs

$ mkdir scratch-agent && cd scratch-agent && git init -q . && k6 x agent status
[-] Claude Code
   - Missing: .mcp.json
   - Hint: k6 x agent init claude-code
...
[+] k6 MCP support
   - Found at /usr/bin/k6

$ k6 x agent init claude-code --dry-run
Claude Code (dry-run):
  [create] .claude/skills/k6-browser-test/SKILL.md (3753 bytes)
  ...
  [merge] .mcp.json (140 bytes)
  [merge] .claude/settings.local.json (83 bytes)

$ k6 x agent init claude-code
Initializing k6 agents for Claude Code
Claude Code
   Created 45 file(s)
Done.

$ cat .mcp.json
{ "mcpServers": { "k6": { "args": ["x", "mcp"], "command": "k6", "type": "stdio" } } }
$ cat .claude/settings.local.json
{ "enableAllProjectMcpServers": true, "enabledMcpJsonServers": ["k6"] }

$ k6 x agent init claude-code            (second run)
   Updated 2 file(s)
$ k6 x agent init claude-code --force
   Updated 45 file(s)
$ k6 x agent status
[+] Claude Code
   - .mcp.json detected
$ ls ~/.claude ~/.claude.json
ls: cannot access '/home/ubuntu/.claude': No such file or directory      (nothing written outside the project)
```

Full copy of the 45 files: `ai/reference/agent-init-claude-code/`.

Seen once, later the same day:

```text
$ k6 x openapi ~/quickpizza/quickpizza-openapi.yaml --out client.ts
level=error msg="Failed to provision a k6 binary with required dependencies. ..." error="building binary: building binary: status 429 Too Many Requests"
```

A retry worked. `K6_AUTO_EXTENSION_RESOLUTION=false ~/.cache/k6/builds/045b.../k6 x mcp --help` works offline.

## 23.3 the MCP server, spoken to by hand

```text
$ python3 ai/mcp/mcp_client.py list
== tools (6)
  get_documentation   info   list_sections   run_script   search_terraform   validate_script
== prompts (2)
  convert_playwright_script   generate_script
== resources (1)
  k6 best practices
== resource templates (0)

$ python3 ai/mcp/probe_k6_mcp.py ../reference/k6-mcp
PROMPTS: [('convert_playwright_script', ['playwright_script']), ('generate_script', ['description'])]
RESOURCES: [('docs://k6/best_practices', 'k6 best practices')]
-- info [info] isError=False  '{"version":"dev","k6_version":"2.4.0","logged_in":false}'
-- validate_script [validate_good] ... "valid": true, "exit_code": 0
-- validate_script [validate_bad_api] ... "valid": true, "exit_code": 0   stderr: TypeError: Object has no member 'fetch'
-- validate_script [validate_syntax_error] ... "valid": false, "exit_code": 107
-- run_script [run_script] ... "success": true  (2 VUs, 5 s, 10 requests)
-- list_sections ... "count": 14, "total": 1068, "version": "v2.4.x"
-- get_documentation ... "title": "Thresholds"
-- search_terraform isError=True 'Terraform is not installed or not available in PATH. ...'
saved ../reference/k6-mcp/prompt_generate_script.txt  (4280 bytes)
saved ../reference/k6-mcp/prompt_convert_playwright_script.txt  (8722 bytes)

run_script limits:
  {'duration': '10m'}  -> error 'PARAMETER_VALIDATION: duration cannot exceed 5m0s'
  {'vus': 500, 'iterations': 1} -> success False, exit_code 104 (k6 config error)

$ python3 sections/23-ai-write-tests/final/03_mcp_tools_tour.py
tools:     ['get_documentation', 'info', 'list_sections', 'run_script', 'search_terraform', 'validate_script']
prompts:   ['convert_playwright_script', 'generate_script']
resources: ['docs://k6/best_practices']
== validate_script (invented API)
   valid: true
   exit_code: 0
   summary: {"status": "warning", "description": "Script validation passed but found 1 minor issues", ... "ready_to_run": true}
   issues: [{"type": "network", "severity": "medium", "message": "Network connectivity issue", ...}]
   stderr: {"executor":"shared-iterations","hint":"script exception","level":"error","msg":"TypeError: Object has no member 'fetch'...
== run_script (2 VUs, 3 s)
   http_reqs......................: 6      1.994499/s
== list_sections: docs v2.4.x, 1068 pages in total
== get_documentation: 'Thresholds', 17817 characters of markdown
```

HTTP transport: `k6 x mcp --transport http --addr :18080` answered `initialize` over curl with the same
server info.

## 23.4 to 23.7 golden scripts

```text
$ k6 run -q 04_prompt_to_script.js
    ✓ 'rate>0.99' rate=100.00%          checks
    ✓ 'count==0' count=0                dropped_iterations
    ✓ 'p(95)<500' p(95)=114.82ms        http_req_duration{name:POST /api/pizza}
    ✓ 'rate<0.01' rate=0.00%            http_req_failed
(first version had preAllocatedVUs: 10 and failed with dropped_iterations count=3; fixed to 20, kept as a teaching comment)

$ k6 run -q 05_openapi_suite.js
    checks_succeeded...: 100.00% 105 out of 105
    ✓ GET /api/quotes -> 200 ... ✓ POST /api/pizza -> 401 ✓ GET /api/ratings -> 401 ... ✓ DELETE /api/ratings/{id} -> 204 ✓ GET /api/ratings/{id} -> 404
    http_reqs......................: 103   4.035435/s

$ k6 run -q ai/golden/05_openapi_suite_slowshop.js
    ✓ GET /api/cart -> 401 ... ✓ POST /api/orders -> 201 ✓ GET /api/orders/{id} -> 200
    http_reqs......................: 138   5.858529/s          exit code: 0

$ k6 x openapi ~/quickpizza/quickpizza-openapi.yaml --out ai/golden/generated/quickpizza-client.ts   (1617 lines)
$ k6 run -q ai/golden/05_generated_client_demo.ts
    ✓ login 200 ✓ register 201 ✓ pizza 200 ✓ rating 201      http_reqs: 32     exit code: 0

$ python3 ai/samples/make_har.py http://localhost:3333 quickpizza-session.har
wrote quickpizza-session.har: 16 entries, token=FBdbhZhiEHxQZLkS, pizza_id=9737
$ k6 run -q 06_har_to_k6.js
    checks_succeeded...: 100.00% 54 out of 54      ✓ 'p(95)<500' p(95)=103.05ms
$ npx -y har-to-k6 quickpizza-session.har -o har-raw.js      (deterministic baseline, 128 lines)
    79:    '{"username": "har_user_1795028625", "password": "recorded-pass-1"}',
   104:        Authorization: 'Token FBdbhZhiEHxQZLkS',
    http_req_failed................: 6.25%  1 out of 16     (the replayed username is already taken)

$ npx -y newman run ai/samples/quickpizza.postman_collection.json
│              requests │                 4 │                0 │
│            assertions │                 5 │                0 │
$ k6 run -q 06_postman_to_k6.js
    ✓ 'p(95)<500' p(95)=98.06ms     ✓ status is 201 ✓ status is 200      exit code: 0
(one earlier run on the shared box showed p(95)=655ms and failed the threshold; other agents were loading QuickPizza)

$ K6_BROWSER_HEADLESS=true k6 run -q 07_playwright_to_k6_browser.js
    ✓ 'p(75)<0.1' p(75)=0.025914     browser_web_vital_cls
    ✓ 'p(75)<200' p(75)=18ms         browser_web_vital_inp
    ✓ 'p(75)<2500' p(75)=140ms       browser_web_vital_lcp
    iterations..................: 2          exit code: 0
(same script with the expected text changed to "Nope!": exit code 108, the failed expect aborts the run)
```

`ai/samples/order-pizza.spec.ts` was NOT run with Playwright (not installed on the box).

## 23.9 rules and skill

```text
$ bash 09_install_rules.sh /tmp/a10proj
wrote /tmp/a10proj/CLAUDE.md
wrote /tmp/a10proj/.claude/skills/course-k6-framework/SKILL.md
---
name: course-k6-framework
description: Use when writing, changing or reviewing a k6 test in this repository's framework/ folder ...
  skill: course-k6-framework

Golden framework test (files copied into a scratch copy of framework/):
$ npx tsc --noEmit && npx eslint flows/repeat-customer.flow.ts tests/repeat-customer.test.ts && npx prettier --check ...
STATIC_OK
$ k6 run -q -e PROFILE=smoke tests/repeat-customer.test.ts
    ✓ register: status 201 ... ✓ list ratings: every pizza I rated is there
    http_reqs......................: 72    2.033358/s     iterations: 8     exit code: 0
```

## 23.10 the eight mistakes (flawed, then fixed)

```text
m1 flawed   http_reqs: 160   9.991579/s    (asked for 20/s)                         exit code: 0
m1 fixed    http_reqs: 300   17.7/s over the run incl. graceful stop; dropped_iterations 0   exit code: 0
m2 flawed   http_reqs: 82286  8227.58817/s  (5 "users")                              exit code: 0
m2 fixed    http_reqs: 27     2.191281/s                                             exit code: 0
m3 flawed   ✗ registered (201)  ↳ 12% — ✓ 1 / ✗ 7                                    exit code: 99
m3 fixed    ✓ registered (201)  8 out of 8                                           exit code: 0
m4 flawed   level=info msg="logging in as default with 12345678"                     exit code: 0
m4 fixed    level=info msg="logging in as default with ***SECRET_REDACTED***"        exit code: 0
m4 fixed, no --secret-source: "Uncaught (in promise) no secret sources are configured", ✗ 'count>=1' count=0   exit code: 99
m5 flawed   ✗ add to cart 201 ↳ 0% — ✓ 0 / ✗ 4   ✗ order 200 ↳ 0% — ✓ 0 / ✗ 4        exit code: 99
m5 fixed    ✓ login gave a token ✓ add to cart 201 ✓ checkout 201 ✓ order 200        exit code: 0
m6 flawed   ✗ status is 200 ↳ 0% — ✓ 0 / ✗ 20                                        exit code: 0
m6 fixed    ✗ 'rate>0.99' rate=0.00%  ✗ 'rate<0.01' rate=100.00%                     exit code: 99
m6 fixed -e TOKEN=...   all thresholds ✓                                             exit code: 0
m7 flawed   level=error msg="TypeError: Object has no member 'fetch' ..." x3, ✓ 'rate<0.01' rate=0.00%   exit code: 0
m7 fixed    ✓ 'count>=3' count=3                                                     exit code: 0
            (first version used checks: ['count>=3']: k6 refuses it, "unsupported aggregation method count on metric of type rate", exit 104)
m8 flawed   ✓ 'p(95)<300' p(95)=0s   (threshold with no data); 22 distinct name tags in --out json   exit code: 0
m8 fixed    ✓ 'p(95)<300' p(95)=1.09ms ✓ 'count>=20' count=20; names: "GET /api/ratings/{id}", "POST /api/ratings"   exit code: 0
```

Mistake 5 runs against SlowShop because QuickPizza accepts any 16-character token
(`Authorization: Token 0000000000000000` returns 200, and a token still works after logout), so a recorded
token does not fail there.

## Assignment

```text
$ k6 run -q assignments/ai_generated_ratings_test.js
    ✗ got pizza ↳ 99% — ✓ 963 / ✗ 1     http_reqs: 3856   190.208626/s  (asked for 30 ratings/s)   exit code: 0
$ k6 run -q --secret-source=mock=qp_new_user_password=assignment-pass-1 assignments/solution/fixed.js
    ✓ 'count==0' count=0 ✓ 'p(95)<300' p(95)=47.71ms ✓ 'count>=500' count=1923     iterations: 601  28.347125/s   exit code: 0
```

## Full verification run

See the end of `sections/24-ai-analyse-results/RUNLOG.md` (one script covers both sections).
