# The house rules block (paste once, or keep in CLAUDE.md)

Every prompt in this library works on its own. This block is the short list of facts an assistant most often gets
wrong about k6 today. Paste it at the top of a chat, or save it as `CLAUDE.md` (Claude Code), `AGENTS.md` (Codex,
OpenCode), `.cursor/rules/k6.md` (Cursor) or `.github/copilot-instructions.md` (Copilot) in your test repository, so
every prompt you send gets it for free.

Why it exists: models learnt k6 from years of blog posts. Many of those posts use APIs that k6 v2 removed. Grafana's
own guidance for AI-assisted k6 work makes the same point: ground the model in the docs of the version you run, then
run what it writes (see `recordings/research/28.1.md` for the sources).

## The block

```text
<k6_house_rules>
k6 version: {{K6_VERSION, e.g. v2.4.0}}. Write for this version only. If you are not sure an API, option, executor
or CLI flag exists in this version, say so and look it up (k6 MCP get_documentation, or ask me to run
`k6 x docs <topic>`). Never guess an API.

Removed or wrong in this version, never use:
- `k6 login` (use `k6 cloud login`), `k6 cloud script.js` (use `k6 cloud run script.js`)
- the `externally-controlled` executor, `k6/experimental/browser` (use `k6/browser`), `options.ext.loadimpact`
- the FID web vital (the browser vitals are LCP, INP, CLS; LCP and INP in milliseconds, CLS has no unit)
- `--no-summary` (use `--summary-mode=disabled`)

Always:
- Target URL from `__ENV.BASE_URL` with a local default. Only hosts I own: {{ALLOWED_HOSTS}}.
- A request RATE ("per second", "per minute") means an arrival-rate executor with `preAllocatedVUs` and a
  `dropped_iterations` threshold. A number of USERS means a VU executor.
- Thresholds, not only checks: at least `checks`, `http_req_failed` and a percentile per important route.
  A test that cannot fail is not a test.
- One `name` tag per route template (`GET /api/orders/{id}`), never a raw URL with an id in it.
- Secrets through `k6/secrets` and `--secret-source`, never in the file, never in `__ENV`, never in a log line.
- Correlate every server-made value (tokens, ids) from the response that made it. No recorded literals.
- Metrics out through OpenTelemetry (`--out opentelemetry`) unless the project says otherwise.

Evidence rule for any analysis: every claim cites a metric value, a log line or a trace id from the inputs I gave
you. A number that is not in the inputs is not allowed. If the inputs cannot answer, write "not enough data" and
name what is missing.

Done means proof: you ran it (or I ran it and pasted the output) and we read the THRESHOLDS block, the exit code
and every `level=error` line. `valid: true` from a validator is not proof: k6 exits 0 when an iteration throws.
</k6_house_rules>
```

## How to adapt it
- `{{K6_VERSION}}`: the output of `k6 version` on the machine that runs the tests.
- `{{ALLOWED_HOSTS}}`: your test environments, for example `localhost:3333, localhost:8081, perf.staging.example.internal`.
- Add your team's own rules under "Always": the helper library to use, the folder layout, the threshold builder,
  tag names your dashboards expect.
- Keep it short. Claude Code's guidance is to keep `CLAUDE.md` concise and move long procedures into skills that
  load only when needed.

## Check it is working
Ask the assistant: "Which k6 executor would you use for 50 orders per second, and which CLI command uploads a test
to Grafana Cloud?" With the block loaded the answer is `constant-arrival-rate` (with `preAllocatedVUs` and a
`dropped_iterations` threshold) and `k6 cloud run`. If it says `k6 cloud script.js`, the block was not loaded.
