# Prompt: plain language to a k6 script

The k6 MCP server has a prompt for this, `generate_script`, with one argument, `description`. In Claude Code type
`/mcp__k6__generate_script` and give it the text below. Its full text is saved in
`ai/reference/k6-mcp/prompt_generate_script.txt`: it tells the model to read the docs with `list_sections` and
`get_documentation`, read `docs://k6/best_practices`, save the file under `k6/scripts/`, call `validate_script`,
then offer `run_script`.

## A weak description (try it first, on camera)

```text
Write a load test for QuickPizza.
```

Expect: the public demo URL, 10 VUs, no thresholds or generic ones, one GET.

## The description we use

```text
Goal: find out if QuickPizza can take 5 pizza orders per second for 20 seconds.

Facts (do not change or invent any of these):
- Target: http://localhost:3333 only. Read it from the BASE_URL environment variable with that default.
- Login: POST /api/users/token/login with JSON {"username":"default","password":"12345678"} returns {"token":"..."}.
- Order: POST /api/pizza with header "Authorization: Token <token>" and a JSON body {"maxNumberOfToppings":5}
  returns 200 and {"pizza":{"id":...,"name":...}}.
- Rate: POST /api/ratings with the same header and {"pizza_id":<id from the order>,"stars":5} returns 201.

Rules:
- "5 per second" is an arrival rate. Use an arrival-rate executor and say how many VUs you pre-allocated and why.
- Log in once per virtual user, not once per iteration.
- A user reads the pizza for 1 to 3 seconds before rating it.
- Pass/fail: p95 of the order request under 500 ms, less than 1% failed requests, more than 99% checks pass,
  no dropped iterations.
- Give every request a name tag that is the method and path.

Proof:
- Call validate_script and show me its stderr as well as its "valid" flag.
- Then call run_script once with the script's own options and show the thresholds section.
```

## What to compare with the golden script

Executor, where the login happens, where the pizza id comes from, the four thresholds, name tags, and whether the
AI showed stderr. Then run the review checklist from the review lesson.
