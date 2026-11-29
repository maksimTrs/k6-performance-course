# Prompts typed on camera (sections 24, 25 and 28)

Each file holds the EXACT text typed into Claude Code in that lesson (one line, as typed). Paths are relative to the
repo root, where Claude Code is started. Several prompts point at a longer prompt file in `ai/prompts/`; that file is
part of the lesson material too.

| File | Lesson | Typed where | Refers to |
|---|---|---|---|
| 24.3_info_tool.md | `k6 x agent init` and the k6 MCP server | `~/k6-ai-demo` (fresh project after `k6 x agent init claude-code`) | - |
| 24.5_generate_script.md | Prompt to script | repo root | `ai/prompts/04_prompt_to_script.md` |
| 24.6_openapi_suite.md | From an OpenAPI file to a full test suite | repo root | `ai/prompts/05_openapi_to_suite.md` |
| 24.7_har_to_k6.md | From a HAR or a Postman collection to k6 | repo root | `ai/prompts/06_har_to_k6.md` |
| 24.8_convert_playwright.md | Playwright test to k6 browser test (1st message, the k6 MCP prompt) | repo root | `ai/samples/order-pizza.spec.ts` |
| 24.8_extra_rules.md | Playwright test to k6 browser test (2nd message) | repo root | `ai/prompts/07_playwright_to_k6_browser.md` |
| 24.10_repeat_customer.md | Skills and project rules | repo root, with `CLAUDE.md` + the course skill installed | `ai/prompts/09_framework_test.md` |
| 24.11_review_m5.md | Reviewing AI scripts: the eight mistakes | repo root | `sections/23-ai-write-tests/final/10_review_checklist.md` |
| 25.5_grafana_mcp_query.md | Grafana MCP (section 25) | repo root | the testid and time window of the recorded run |
| 25.6_root_cause.md | Root cause (section 25) | repo root | `sections/24-ai-analyse-results/final/06_root_cause_workflow.md` |
| 28.*.md (18 files) | Section 28, the prompt library (two prompts per lesson) | repo root; 28.7 and 28.8 with the Grafana MCP server | each file holds the typed line AND the filled library prompt it points to (`ai/prompts/library/`) |

Configs shown on screen with these prompts: `ai/configs/lessons/`.
