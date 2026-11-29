# 4. Prompts for writing and converting k6 scripts

Lesson 28.4. Research and sources: `recordings/research/28.4.md`. Earlier lessons with full worked examples:
section 24 (prompt to script, OpenAPI, HAR and Postman, Playwright, project rules).

Two rules for this chapter. **Deterministic tool first, model second:** `har-to-k6`, `postman-to-k6` and
`k6 x openapi` turn a recording or a spec into a faithful skeleton; the model then adds what tools cannot do
(correlation, per-user data, think time, the load model, thresholds, name tags). **Run it before you believe it:**
`validate_script` runs one iteration and reports `valid: true` even when every iteration throws a TypeError.

---

### P4.1 Requirement to script, with the facts locked
**When to use:** writing a new test from a plain-language need. In Claude Code you can pass the text as the
`description` of `/k6:generate_script`, or send it as a normal message.
**Attach:** nothing; the facts are in the prompt.

```text
Goal: {{THE QUESTION THE TEST ANSWERS, e.g. can the shop take 5 orders per second for 10 minutes}}.

Facts (do not change or invent any of these):
- Target: {{BASE_URL}} only, read from the BASE_URL environment variable with that default.
- Login: {{METHOD PATH, BODY, WHERE THE TOKEN IS IN THE RESPONSE, HOW IT IS SENT}}. Credentials come from a k6
  secret named {{SECRET_NAME}} (k6/secrets, --secret-source), never from the file.
- Steps: {{EACH REQUEST: method, path, body, expected status, which value from which response it needs}}.
- Load: {{NUMBER WITH ITS UNIT: "N per second" or "N users"}} for {{DURATION}}.

Rules:
- k6 {{K6_VERSION}}. A rate means an arrival-rate executor: say how many VUs you pre-allocated and why. Users mean a
  VU executor.
- Log in once per virtual user, not once per iteration. Read every id and token from the response that made it.
- Think time where a person reads: a random sleep of {{MIN}}-{{MAX}} s.
- A name tag on every request: method plus route template.
- Thresholds: {{YOUR LIMITS, e.g. p95 of the order request < 500 ms, failed requests < 1%, checks > 99%}}, plus
  dropped_iterations count==0 for an arrival-rate test.
- Mark any value you had to choose yourself with `// ASSUMPTION:`.

Proof: save the script to {{PATH}}. Validate it and show me stderr as well as the valid flag. Then run it once for
{{SHORT_DURATION}} with its own options and show me the THRESHOLDS block and the exit code. If you cannot run
commands, give me the commands and wait for my output.
```

**Good output:** a script, the validation stderr (empty or explained), a short run with every threshold listed.
**Check before you trust it:** the eight-mistake review (P5.1). Exit code 0 with all thresholds shown; zero
`level=error` lines.

### P4.2 OpenAPI to a test suite (generated client + model-written scenarios)
**When to use:** you have an OpenAPI 3 file for the service.
**Attach:** the spec file path (Claude Code reads it) or the spec in `<openapi>` tags.

```text
Spec: {{PATH TO openapi.yaml|json}} (OpenAPI 3).

Step 1: generate a typed client with `k6 x openapi {{PATH}} --out {{CLIENT_PATH}}.ts` and show me how many operations
it contains. If you cannot run it, give me the command.
Step 2: write {{SUITE_PATH}}.ts that uses that client. Use ONLY operations that exist in the spec. For each operation
in {{SCOPE, e.g. the cart and order tags}}: one happy-path call with a check on the documented success status, and
the documented error responses we can trigger safely (401 without a token, 404 for an id that does not exist). Add a
name tag (method + path template) to every call: the generated client does not set one. Apply the spec's security
scheme for authenticated calls; the generator does not.
Step 3: thresholds per scenario: checks rate, http_req_failed (only for calls that should succeed: mark expected error
calls with `responseCallback` or tags so they do not count as failures), p95 per route = {{LIMIT}}.
Proof: run it once with 1 VU and 1 iteration, show the checks list and the exit code.
```

**Good output:** one check per operation in scope, negative cases, name tags, a green single-iteration run.
**Check before you trust it:** count operations in scope in the spec vs checks in the output. Every path in the
script exists in the spec (search for it).

### P4.3 HAR to k6 in four passes
**When to use:** you recorded a browser session (DevTools "Save all as HAR") and want a protocol-level test.
**Attach:** the HAR, AFTER redaction (P3.1 style), and optionally the `har-to-k6` output.

```text
Inputs: the redacted HAR {{HAR_PATH}}, and the raw conversion from `npx har-to-k6 {{HAR_PATH}} -o raw.js` (run it
first, or tell me to).
Do not write the final script yet. Work in four passes and show each as a table:
1. NOISE: every request in the HAR | keep or drop | why (third-party hosts, analytics, fonts, assets we do not load
   test). Count entries in and requests kept.
2. CORRELATION: every value created by the server and reused later (tokens, ids, csrf values) | the request that
   creates it | how to extract it (JSON path, header, k6 `findBetween`) | every request that reuses it.
3. DATA: every value typed by the user (names, e-mails, search words) | make it unique per VU and iteration, or read
   it from a SharedArray file.
4. TIMING: the gaps between user steps in the HAR, as think time.
Then write {{OUT_PATH}}.js from raw.js applying the four tables. No recorded token, id or user value may remain as a
literal. Proof: run 2 VUs for 2 iterations each; iteration 2 must pass too, because recorded values break there.
```

**Good output:** four tables, then a script without literals, and a run where the second iteration passes.
**Check before you trust it:** `grep` the script for the recorded token and ids from the HAR (they must be gone).
Requests kept = HAR entries minus dropped ones.

### P4.4 Postman collection to k6: translate, do not embed
**When to use:** the team has a Postman collection with tests.
**Attach:** the exported collection JSON (v2.1) with secrets removed.

```text
Collection: {{PATH}}. Convert it to a k6 script {{OUT_PATH}}.js.
First show a mapping table: each Postman item (folder / request / pm.test assertion / pm.environment or
pm.collectionVariables / pre-request script) | its k6 equivalent (group / http call with name tag / check / __ENV or a
local variable / code before the request). Then list every Postman feature you could NOT translate
(pm.sendRequest, postman.setNextRequest, external libraries) and what the test loses because of it.
Rules: base URL from __ENV.BASE_URL; credentials from k6 secrets; each pm.test becomes a check with the same name;
values set by one request and used by the next are correlated in code. Proof: run it once (1 VU, 1 iteration) and show
the checks, then compare with `npx newman run {{PATH}}` (number of requests and assertions should match).
```

**Good output:** a mapping table, an honest "not translated" list, a run whose request and check counts match Newman.
**Check before you trust it:** compare counts with Newman yourself.

### P4.5 Playwright test to a k6 browser test
**When to use:** you have a Playwright spec of a user journey and want Web Vitals under load. In Claude Code, start
with `/k6:convert_playwright_script` and your spec, then send this as the follow-up.
**Attach:** the spec file path.

```text
Spec: {{SPEC_PATH}}. Convert it to a k6 browser test at {{OUT_PATH}}.js for k6 {{K6_VERSION}}, using `k6/browser`
(never k6/experimental/browser).
Rules: one browser context per iteration, closed in a finally block; every locator from the spec kept, and listed
side by side with the original; `expect` assertions become checks, and for a check that awaits a promise use
`check` from the k6 jslib k6-utils, or await the value first; Web Vitals thresholds at p75 with the right units:
browser_web_vital_lcp in ms, browser_web_vital_inp in ms, browser_web_vital_cls without a unit (never FID, and never an
LCP budget under the CLS name). List every Playwright feature that has no k6 equivalent.
Proof: run it with K6_BROWSER_HEADLESS=true for 2 iterations; show the three vitals and the exit code.
```

**Good output:** a locator mapping table, three vitals thresholds with correct metric names, a passing run.
**Check before you trust it:** compare each threshold's metric name with its unit; change the expected text on purpose
and confirm the run fails.

### P4.6 JMeter, Gatling or Locust to k6: the mapping report first
**When to use:** migrating an existing test suite. There is no maintained converter; the model does the mapping, you
decide the load model.
**Attach:** the source file (`.jmx` XML, Gatling simulation, `locustfile.py`) with secrets removed.

```text
<source_test tool="{{JMeter | Gatling | Locust}}">
{{PASTE THE FILE}}
</source_test>

Do not write k6 code yet. Produce a mapping report:
1. Every element in the source (thread group / scenario / user class; sampler or request; extractor; assertion;
   timer or wait_time; CSV / feeder; config) | line or XML path | its k6 equivalent (scenario, http call with a name
   tag, response parsing, check, sleep, SharedArray, options) | notes.
2. Count of requests in the source vs requests you plan in k6. They must match or each difference is explained.
3. LOAD MODEL per group: is the source closed (a fixed number of threads or users) or open (an injection or arrival
   rate)? Which k6 executor keeps the SAME meaning, and what would change if we switched model.
4. Anything you cannot map.
Stop and wait for my approval of the report. After I approve, write the script for k6 {{K6_VERSION}} and run it with
1 VU and 1 iteration.
```

**Good output:** a complete mapping, equal request counts, a load model decision per group, a pause for approval.
**Check before you trust it:** count samplers in the source yourself. "100 threads" must not have become "100 per
second".

### P4.7 Wire secrets and test data properly
**When to use:** a script has credentials or a data file and you want them done right.
**Attach:** the script.

```text
<script>
{{PASTE THE SCRIPT}}
</script>

Change only how credentials and test data are handled:
- Every password, token or API key moves to `k6/secrets` (`await secrets.get('{{NAME}}')`), supplied with
  `--secret-source=file=secrets.env` locally and `--secret-source=mock=...` in a demo. Never __ENV for secrets: k6
  redacts secret-source values in logs, not environment values.
- Data that VUs read goes into a `SharedArray` loaded once; each iteration picks a unique row using
  `exec.scenario.iterationInTest` (or explain why reuse is fine for this data).
- Users or orders the test creates are cleaned up in teardown(), or say why they cannot be.
Show the diff only, then the run command, and add one temporary log line that prints the secret so I can see it
redacted as ***SECRET_REDACTED***. Remove that line before we commit.
```

**Good output:** a small diff, a run command with `--secret-source`, a redacted log line.
**Check before you trust it:** run it and look for `***SECRET_REDACTED***`; `grep` the file for the real values.

### P4.8 Modernise an old script or blog snippet
**When to use:** code from an old tutorial, an old repo, or an assistant that learnt from them.
**Attach:** the script and the output of `k6 version`.

```text
k6 version: {{OUTPUT OF k6 version}}.
<old_script>
{{PASTE}}
</old_script>

List every import, function, option, executor, metric name and CLI command in this script (and in its comments or
README lines I pasted) that is removed, renamed or changed in this k6 version. Known removals include
k6/experimental/browser, the externally-controlled executor, the FID web vital, options.ext.loadimpact, `k6 login`,
`k6 cloud script.js` and `--no-summary`. For each: old | new | source (docs page or release note slug; look it up with
get_documentation if you have it, otherwise say "not verified") | behaviour change yes/no and what changes.
Then give the updated script as a diff. Do not change anything that is not on the list.
```

**Good output:** a change table with a source per row, a minimal diff.
**Check before you trust it:** run old and new; anything marked "behaviour change: yes" must show the expected
difference in the summary.

### P4.9 A TypeScript k6 test that type-checks
**When to use:** your team writes tests in TypeScript.
**Attach:** the JavaScript test or the requirement.

```text
Write (or convert) {{OUT_PATH}}.ts for k6 {{K6_VERSION}}. k6 runs .ts files directly but does NOT type-check them,
so also: add @types/k6 as a dev dependency, a tsconfig.json with "noEmit": true and "strict": true, and an npm script
"typecheck": "tsc --noEmit". Type the response bodies you parse with small interfaces. No Node.js built-ins and no npm
imports at run time (k6 is not Node); only k6 modules and jslib URLs.
Proof: run `npm run typecheck` (must print nothing) and `k6 run --vus 1 --iterations 1 {{OUT_PATH}}.ts`.
```

**Good output:** the test, the tsconfig, a clean typecheck, a one-iteration run.
**Check before you trust it:** introduce a typo in a property name; `tsc` must fail while `k6 run` would not.

---

Ideas credited (our wording throughout): the research-validate-run workflow follows the k6 MCP server's own prompts
and Grafana's k6 AI docs (mcp-k6 is AGPL-3.0: ideas credited, text not copied); the converter-first approach follows
Grafana's HAR converter page, `har-to-k6` and `@apideck/postman-to-k6` (Apache-2.0) and `k6 x openapi`; the
correlation table follows k6 Studio's autocorrelation review; browser rules follow the k6 browser docs and the
Playwright migration guide; secrets follow the k6 secret-source docs; TypeScript follows the k6 TypeScript docs.
