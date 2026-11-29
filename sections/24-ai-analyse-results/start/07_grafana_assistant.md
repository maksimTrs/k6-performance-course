# 24.7 Grafana Assistant investigations

**Class: demo, `needs-owner-account`.** Grafana Assistant runs inside Grafana Cloud. It cannot be run on the
build box (no account, no login), and nothing in this file was executed by us. The owner records it signed in
to a Grafana Cloud stack that receives the course telemetry.

## What the lesson shows
The same investigation as lesson 24.6, done by the assistant that is built into Grafana Cloud instead of by
Claude Code plus an MCP server. Same data, same method, different seat: the viewer learns that the method
(hypothesis, query, confirm or reject, cite) is what matters, not the tool.

## Setup the owner needs before recording
1. A Grafana Cloud stack (the free tier is enough to try; VERIFY the current Assistant allowance on that tier).
2. Telemetry in the cloud stack: point the course's Alloy at Grafana Cloud OTLP (Section 21 sets this up), or
   run the test with Grafana Cloud k6 so the run is already there.
3. Run `bash ai/analysis/run_test.sh candidate slow_supplier` so there is a run with a real problem and a
   known answer (the supplier call).

## What to record
| Step | Action | Compare with |
|---|---|---|
| 1 | Open the Assistant, ask: "Recommendations got slow in the last 15 minutes on service slowshop. Find out why. List your hypotheses first and show the query for each." | the prompt in `06_root_cause_workflow.md` |
| 2 | Watch which queries it runs (PromQL, LogQL, TraceQL) and open one in Explore | the table of expected tool calls in 24.6 |
| 3 | Ask: "Which hypotheses did you reject, and with what number?" | H1 and H2 in the replay output |
| 4 | Ask it to open the slow trace | the trace id found by `06_root_cause_replay.py` |
| 5 | If the stack has it, start an Assistant investigation from an alert or a k6 test run and show the report it produces | `investigation.json` |
| 6 | Apply the evidence rule: pick two sentences from its answer and find the query behind each | lesson 24.1 |

## Say on camera
- It has the same eyes as the Grafana MCP server, with your Grafana permissions. It is not smarter about
  your system than the data you send it.
- Its answer is a draft. The check is the same: does each claim have a query, a trace or a log line you can open?
- Data leaves your process boundary when you use a hosted assistant: read your company's rules first (lesson 24.10).

## VERIFY before recording
- VERIFY: the product names and menu entries on the day (Assistant, Assistant investigations) and which
  Grafana Cloud plans include them.
- VERIFY: whether a k6 test run page has a direct "ask the Assistant" entry point in the current release.
