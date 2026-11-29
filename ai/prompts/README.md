# Prompts used in Sections 23 and 24

Each file is a prompt you paste into Claude Code (started in the repo root, after `k6 x agent init claude-code`).
Every prompt has the same four parts, because a prompt for a test script is a small test plan:

1. **Goal**: what question the test must answer.
2. **Facts**: target URL, endpoints, credentials source, numbers. Things the AI must not invent.
3. **Rules**: what a good script contains (points at `CLAUDE.md` when the project has one).
4. **Proof**: what the AI must run and show before it says it is done.

| Prompt | Lesson | Golden answer (written and run by us) |
|---|---|---|
| `04_prompt_to_script.md` | 23.4 | `sections/23-ai-write-tests/final/04_prompt_to_script.js` |
| `05_openapi_to_suite.md` | 23.5 | `.../05_openapi_suite.js`, `ai/golden/05_openapi_suite_slowshop.js`, `ai/golden/05_generated_client_demo.ts` |
| `06_har_to_k6.md` | 23.6 | `.../06_har_to_k6.js` |
| `06_postman_to_k6.md` | 23.6 | `.../06_postman_to_k6.js` |
| `07_playwright_to_k6_browser.md` | 23.7 | `.../07_playwright_to_k6_browser.js` |
| `09_framework_test.md` | 23.9 | `ai/golden/framework/` |
| `24_06_root_cause.md` | 24.6 | `sections/24-ai-analyse-results/final/06_root_cause_replay.py` |

The golden answers are for judging the AI's output, not for pasting. A different script that passes the review
checklist (lesson 23.10) is just as good. No model was run on the build box: the box has no API key and no login.
