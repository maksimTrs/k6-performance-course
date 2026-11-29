# Prompt: Playwright test to k6 browser

The k6 MCP server ships the prompt: `convert_playwright_script`, one argument `playwright_script`, which accepts
the script text or a file reference such as `@ai/samples/order-pizza.spec.ts` (the file must be inside the
directory the server was started in). In Claude Code: `/mcp__k6__convert_playwright_script`.
Full text: `ai/reference/k6-mcp/prompt_convert_playwright_script.txt`.

Add this after it, because the shipped prompt does not say it:

```text
Extra rules for this project:
- One journey function, one page, closed in finally.
- Web Vitals thresholds at the 75th percentile: LCP under 2500 ms, CLS under 0.1, INP under 200 ms.
- Read BASE_URL and QP_PASSWORD from __ENV with the same defaults as the Playwright file.
- 1 VU, 2 iterations. Think time where a person would read.
- Tell me which Playwright features you could not convert.
```

## Read the shipped prompt before you trust it

Two things we found in mcp-k6 v0.7.0 by reading the saved text:

- Its Web Vitals lines say "`browser_web_vital_cls` should be under 2.5 secs". 2.5 seconds is the LCP budget.
  The CLS line further down (0.1 / 0.25) is the correct one. A model that follows the first line writes a CLS
  threshold of 2500, which can never fail.
- It tells the model to prefer `expect` from the k6-testing jslib. That works (we use 0.6.1), and a failed
  `expect` aborts the run with exit code 108. It does not feed the `checks` metric, so a `checks` threshold in
  the same script has no data and passes.
