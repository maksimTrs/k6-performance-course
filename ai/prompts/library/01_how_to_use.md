# 1. How to use this prompt library and adapt any prompt

Lesson 28.1. Research and sources: `recordings/research/28.1.md`.

## The shape of every prompt here

Every prompt in the library has the same five parts, in this order, because that order works for long inputs:

1. **Inputs first**, each in its own tag (`<summary_json>`, `<openapi>`, `<logs>`). Models answer long-context
   questions better when the documents come before the question (Anthropic's long-context guidance).
2. **The task**, in one or two sentences: what question the output must answer.
3. **Facts you must not change**: hosts, endpoints, numbers, names. Things the model would otherwise invent.
4. **Rules**: what a good answer contains, and what it must never do.
5. **Proof or output format**: what the model must run, show, or return, in an exact shape.

Placeholders look like `{{LIKE_THIS}}`. Replace every one. A placeholder you leave in is a guess you handed to the
model. The template at the end of this file (P1.8) is the empty skeleton.

## Where the prompts work
- **Claude Code with the k6 MCP server** (`k6 x agent init claude-code` in the repo, then `claude`): the prompts that
  write or run scripts tell the assistant to use `get_documentation`, `validate_script` and `run_script`. The server's
  own two prompts are `/k6:generate_script` and `/k6:convert_playwright_script` (Claude Code 2.1 names MCP prompts
  `/<server>:<prompt>`; older versions used `/mcp__k6__generate_script`).
- **Claude Code with the Grafana MCP server** (`mcp-grafana --disable-write`): the observability prompts tell it to
  discover metric and label names first and to pass the test's time window on every query.
- **Any chat assistant** (no tools): every prompt says "if you cannot run it, give me the command and wait for the
  output". Paste the output back. The rules do not change: no number without a source.

## The course rule, again
Every claim cites a metric, a log line or a trace. Every script is validated AND run, and you read the THRESHOLDS
block, the exit code and every `level=error` line yourself. The "Check before you trust it" line under each prompt is
not optional.

---

### P1.1 Load the house rules
**When to use:** at the start of any chat about k6, or once per repository as `CLAUDE.md`.
**Attach:** nothing. Fill in your k6 version and your hosts.

```text
Before we start, here are the rules for this conversation. Read them, then reply only with "Rules loaded:" and the
three you think I am most likely to break by accident, so I know you read them.

{{PASTE THE <k6_house_rules> BLOCK FROM 00_house_rules.md}}
```

**Good output:** a short reply naming three real rules (for example the executor rule, thresholds, secrets). No code.
**Check before you trust it:** ask one trap question from `00_house_rules.md` ("which command runs a test in Grafana
Cloud?"). The answer must be `k6 cloud run`.

### P1.2 Ask before you write
**When to use:** any time the request is short or vague ("write a load test for our checkout"). Stops the model from
filling gaps with guesses.
**Attach:** whatever you have (a ticket, a paragraph, an API spec).

```text
<request>
{{YOUR SHORT REQUEST}}
</request>

<what_i_have>
{{LIST OR PASTE: the API spec, a ticket, numbers from production, nothing}}
</what_i_have>

Do not write any code or plan yet. First read everything in <what_i_have> (open the files). Do not ask anything the
inputs already answer: instead, list what you learnt from them in one short block, citing the file and the part.
Then list the questions you still need answered to do this well, numbered, most important first. Cover: what question the test must answer, the target host (it must be one I own), the endpoints
and their bodies, how users log in, the load in units (users or requests per second), the pass and fail rules, the
test data, and what must not happen (emails, payments). For each question, say what you would assume if I do not
answer, and mark that assumption "ASSUMPTION". Stop after the list.
```

**Good output:** a short "what I learnt from your inputs" block with citations, then 6-12 numbered questions, each
with a labelled default, and nothing else.
**Check before you trust it:** answer the questions; any ASSUMPTION you did not confirm must still be labelled
ASSUMPTION in whatever the model writes next.

### P1.3 Label every guess
**When to use:** add to the end of any prompt that produces a script, a plan or a report.

```text
Rule for this answer: every value you did not take from my inputs (a host, a number, a field name, a header, a
think time, a threshold) must be marked. In code, put a comment `// ASSUMPTION: <why>` on the line. In text, write
"(assumption)" after it. At the end, add a table: value | where it appears | why you chose it | how I can confirm it.
If there are no assumptions, write "No assumptions".
```

**Good output:** the table at the end; every invented number visible at a glance.
**Check before you trust it:** search the output for numbers and hosts that are not in your inputs and not in the
table. Each one you find is an unlabelled guess: send it back.

### P1.4 Docs first, then code (Claude Code + k6 MCP)
**When to use:** any time the model will use a k6 module or option you have not seen it use correctly before.
**Attach:** nothing; the k6 MCP server provides the docs.

```text
Task: {{WHAT THE SCRIPT MUST DO}}.

Before you write any code:
1. Call the k6 `info` tool and tell me the k6 version it reports.
2. List every k6 module, function, option and executor you plan to use.
3. For each one, call `get_documentation` (use `list_sections` to find the slug) for that version and show the slug
   next to it. If no page documents it, drop it from the plan and tell me.
Only then write the script to {{PATH}}. Then call `validate_script` and show me its `stderr` and `exit_code`, not only
the `valid` flag: k6 exits 0 when an iteration throws, so `valid: true` can hide a TypeError.
If you do not have these tools, tell me which `k6 x docs <topic>` commands to run, and wait for my output.
In your final answer, repeat the version, the module → slug table and the validation output, so I can review them in
one place.
```

**Good output:** a table module → docs slug, then the script, then the validation output including stderr.
**Check before you trust it:** every import in the file appears in the table. Run `k6 run --vus 1 --iterations 2`
yourself and read stderr.

### P1.5 Quote, then conclude
**When to use:** any analysis of a long input (summary JSON, a log extract, a trace, a requirements document).
**Attach:** the input in tags.

```text
<{{INPUT_NAME, e.g. summary_json}}>
{{PASTE}}
</{{INPUT_NAME}}>

Question: {{YOUR QUESTION}}

Work in two steps. Step 1: inside <quotes>, copy the exact lines or values from the input that matter for the
question, each with where it came from (JSON path, line number, trace id). Step 2: answer the question using only
those quotes, citing them as [Q1], [Q2]. If the quotes do not support an answer, say "not enough data" and name what
is missing. Do not use outside knowledge for any number.
```

**Good output:** a short `<quotes>` list with paths, then an answer where every sentence carries [Qn].
**Check before you trust it:** open two quotes in the original and confirm they are exact. An answer sentence with
no [Qn] is opinion.

### P1.6 Second opinion: let the model check itself
**When to use:** after any answer you will act on (a script you will commit, a report you will send).
**Attach:** the first answer and the same inputs. Best in a NEW chat, so the model does not defend its own text.

```text
<inputs>
{{THE SAME INPUTS AS BEFORE}}
</inputs>
<draft>
{{THE ANSWER TO CHECK}}
</draft>

You are reviewing someone else's draft. List: (1) every number in the draft that does not appear in the inputs;
(2) every claim that has no supporting value, log line or trace id in the inputs; (3) for a script, every k6 API you
are not certain exists in k6 {{K6_VERSION}}, and every rule from this list it breaks: executor matches the unit,
thresholds that can fail, name tags on routes with ids, no secrets in code, no recorded tokens. Output a table:
item | where in the draft | problem | evidence. Write "none" for an empty category. Do not rewrite the draft.
```

**Good output:** a table, often short. Empty categories say "none".
**Check before you trust it:** the reviewer can be wrong too: confirm each finding against the inputs before
changing anything.

### P1.7 Turn a library prompt into a slash command or a skill
**When to use:** a prompt you now use every week.
**Attach:** the prompt you want to keep.

```text
I use the prompt below often in this repository. Make it a Claude Code custom command: create
`.claude/commands/{{COMMAND_NAME}}.md` containing the prompt, with `$ARGUMENTS` where the user's input goes and a
one-line description at the top. Keep my wording; do not add new rules. Then show me the file and tell me how to call
it. Do not change any other file.

<prompt>
{{THE LIBRARY PROMPT, FILLED IN WITH YOUR PROJECT'S FIXED FACTS}}
</prompt>
```

**Good output:** one new file, the prompt unchanged except `$ARGUMENTS`, and the call (`/{{COMMAND_NAME}} ...`).
**Check before you trust it:** `git diff` shows only the new file. Call it once and compare with the original prompt's
output. For other assistants, keep the same text as a saved prompt or a rules file.

### P1.8 The blank template
**When to use:** writing your own prompt for a case this library does not cover.

```text
<{{INPUT_1_NAME}}>
{{INPUT 1}}
</{{INPUT_1_NAME}}>

Goal: {{THE QUESTION THE OUTPUT MUST ANSWER, ONE SENTENCE}}.

Facts (do not change or invent any of these):
- {{TARGET HOST, ENDPOINTS, NUMBERS, NAMES}}

Rules:
- {{WHAT A GOOD ANSWER CONTAINS}}
- Every value you did not get from me is marked ASSUMPTION.
- If the inputs cannot answer, write "not enough data" and say what is missing.

Proof / output:
- {{WHAT TO RUN AND SHOW, OR THE EXACT OUTPUT SHAPE}}
- If you cannot run commands, give me the exact command and wait for my output.
```

**Good output:** depends on your goal; the template makes it checkable.
**Check before you trust it:** read the output against the Facts list first, then the Proof list.

---

Ideas credited (our wording throughout): inputs first, tags, examples, "allow I don't know" and quote-then-answer follow
Anthropic's prompt engineering docs (long-context tips, reducing hallucinations); clear goal and output format follow
OpenAI's prompt engineering guide; the research-write-validate-run loop follows the k6 MCP server's own prompts and
Grafana's k6 AI docs (mcp-k6 and the `k6 x agent` skills are AGPL-3.0: ideas credited, no text copied); labelling guesses
follows Grafana Assistant's habit of marking guessed values in generated scripts; slash commands and project rules follow
the Claude Code docs (memory, skills, MCP).
