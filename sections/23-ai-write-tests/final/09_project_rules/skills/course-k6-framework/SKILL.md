---
name: course-k6-framework
description: Use when writing, changing or reviewing a k6 test in this repository's framework/ folder (TypeScript). Covers where each kind of code goes (clients, flows, tests, config, data), the helpers that must be used instead of raw k6 calls, and how to prove the test works.
---

# The course k6 framework

A test here is four thin layers. Put each line of code in the layer that owns it.

| Layer | Folder | Owns | Must not |
|---|---|---|---|
| Client | `framework/clients/` | One method per endpoint. Sends and returns `Reply<T>`. Sets the `name` tag to the route template. | check, sleep, know the order of calls |
| Flow | `framework/flows/` | A user journey: order of steps, `expectOk` checks, `think()` pauses, `group()` | build URLs, import `k6/http`, define options |
| Test | `framework/tests/` | `options = buildOptions({ name })` and a default function that calls one flow | contain requests, URLs, numbers of VUs |
| Config | `framework/config/` | environments (URLs, think time), profiles (load shapes), thresholds | be edited for one test's needs: pass `thresholds` to `buildOptions` instead |

Data lives in `framework/data/` (SharedArray, unique users per VU and iteration). Types live in `framework/types/`.

## Steps for a new test
1. Read `framework/flows/pizza.flow.ts` and `framework/tests/quickpizza.test.ts`. Copy their shape.
2. Does the client already have every endpoint you need? If not, add ONE method to the client, with a type in
   `types/`, after reading the endpoint in the OpenAPI file. Do not call `http` from a flow.
3. Write the flow in `flows/<name>.flow.ts`:
   - `expectOk(reply, 'step name', status)` for every call that returns a body; `expectStatus` for 204.
   - If a step returns `null`, `return`: later steps depend on it.
   - `think()` between user steps. Never `sleep(n)`.
   - Values from a response (ids, tokens) come from that response. Never a literal id.
   - Unique data from `data/index.ts` (`newPizzaUser()`, `shopUserForVu()`).
4. Write the test in `tests/<name>.test.ts`: `buildOptions({ name: 'snake_case_name' })`, plus `thresholds` only
   for an endpoint this test cares about, written as `'http_req_duration{name:POST /api/pizza}'`.
5. Never set `vus`, `duration`, `stages` or an executor in a test. Load comes from `-e PROFILE=`
   (smoke, load, stress, spike, breakpoint, soak).

## Proof
```bash
cd framework
make check                                            # tsc, eslint, prettier
make run TEST=tests/<name>.test.ts PROFILE=smoke      # 30 s, 2 VUs
make inspect TEST=tests/<name>.test.ts PROFILE=load   # the options k6 would use, without running
```
Report: the THRESHOLDS block, the exit code, the checks list, and every `level=error` line. A green run with
zero checks is a broken test.

## Review yourself against the eight mistakes
Wrong executor for a rate; no think time; shared or duplicate test data; hard-coded secrets or URLs; recorded ids
and tokens; checks without thresholds; an API you did not look up; a URL with an id used as a metric name.
Details: `sections/23-ai-write-tests/final/10_review_checklist.md`.
