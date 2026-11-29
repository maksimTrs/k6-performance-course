# Prompt: OpenAPI file to a test suite

Two inputs are in the repo: `apps/quickpizza/quickpizza-openapi.yaml` and `apps/slowshop/openapi.yaml`
(a copy fetched from the running app is in `ai/samples/slowshop-openapi.json`).

## First, the part that needs no AI

```bash
k6 x openapi apps/quickpizza/quickpizza-openapi.yaml --out client.ts            # typed client, one async method per operation
k6 x openapi apps/quickpizza/quickpizza-openapi.yaml --example --out script.ts  # the same plus an empty default function
```

`k6 x openapi` (xk6-subcommand-openapi v0.1.0) is deterministic: same spec, same client, 1,622 lines for QuickPizza.
It writes the client and nothing else: no load shape, no thresholds, no data, no order of calls. Those are the
parts a person or an AI must add. `ai/golden/05_generated_client_demo.ts` uses the generated client.

## The prompt

```text
Read apps/quickpizza/quickpizza-openapi.yaml. Do not use any endpoint, field or status code that is not in it.

Write ONE k6 script with two scenarios:

1. "contract": 1 VU, 1 iteration. Call each operation tagged pizza, ratings, users and system once and check the
   status code the spec documents. Include the negative cases the spec documents: 401 without a token on a
   secured operation, 404 for a rating id that was deleted. Use http.expectedStatuses so an expected 401 or 404
   is not counted as a failed request.
2. "journey": starts after the contract pass. Ramp to 5 VUs, hold 10 seconds, ramp down. Each iteration:
   register a new unique user, log in, ask for a pizza, rate that pizza. Think time 1 to 2 seconds between steps.

Rules:
- Security: the spec's authToken scheme is the header "Authorization: Token <token>". Get the token from loginUser.
- The name tag of every request is METHOD + the path TEMPLATE from the spec (for example "GET /api/ratings/{id}").
- Thresholds per scenario using the scenario tag: contract checks must be 100%; journey p95 under 500 ms,
  failed requests under 1%, checks over 99%.
- Skip the httptesting tag and DELETE /api/ratings (it deletes everybody's ratings).
- The spec does not say how often each operation is called in real life. List every assumption you made about
  the workload at the end of your answer.

Proof: validate_script (show stderr), then run_script, then the list of operations you covered and the ones you
skipped with the reason.
```

## What to look for in review

Operations that do not exist in the spec, a missing `{id}` template in the name tag, destructive calls
(`deleteAllRatings`) inside a load loop, and a workload mix presented as fact.
