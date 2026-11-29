# Section 25: Analyse your own run, and catch a hallucination

A hands-on task for this section: analyse your own run, and catch a hallucination. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

Time: 45 minutes. Needs SlowShop on 8081 and Python 3. No AI account is needed; with one, do step 5 as well.

- Make two runs: `bash ai/analysis/run_test.sh mybase` and `bash ai/analysis/run_test.sh mycand n_plus_one`
   (any fault from the bottleneck lab except `slow_supplier`, which the lessons used).
- Build both packs with `02_build_results_pack.py`. Open `mycand/pack.json` and answer from the pack only:
   which thresholds failed, and which endpoint moved most?
- Run `04_compare_runs.py ai/analysis/runs/mybase ai/analysis/runs/mycand`. It prints your table and saves
   `comparison.json`. In offline mode it then replays the LESSON's recorded reply, whose numbers are not yours,
   so its findings are rejected and the exit code is 2. That is the validator working; read the reasons.
- Write the reply yourself. Copy `ai/analysis/recorded/compare_baseline_candidate.json` to
   `ai/analysis/recorded/compare_mine.json`, replace the findings with three of your own using values from
   YOUR table, and add one finding that you know is false (a cause you cannot prove, or a wrong number).
   Run `python3 sections/24-ai-analyse-results/assignments/solution/check_reply.py ai/analysis/runs/mycand ai/analysis/recorded/compare_mine.json`.
   Hand in: its output, showing three accepted findings and your false one rejected, with the reason.
- (With a key.) Run `03_analyse_run.py ai/analysis/runs/mycand --live`. Did the model state a cause? Was any
   finding rejected? Paste the stderr lines.
- One paragraph: what would you need to look at to prove the cause, and which tool call from lesson 24.6
   would show it?

Solution notes: `assignments/solution/notes.md`.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/24-ai-analyse-results/assignments/` (brief.md, solution).

## Solution notes

- Step 2 with `n_plus_one`: expect `GET /api/products` to move most (the product list loads reviews per row).
  With a 25-second, 10-user run the effect can be small; if no threshold fails, say so. "Nothing failed" is a
  valid result and the comparison table still shows the change.
- Step 3: exit code 2 and "REJECTED ... value mismatch" lines are expected here. The recorded reply cites the
  lesson's run; your comparison has other numbers. `comparison.json` is written before the model step.
- Step 4: a typical false finding is "the database CPU is saturated" with no evidence (rejected: no evidence
  cited) or a p95 copied with a digit changed (rejected: value mismatch). Checked on the build box with the
  lesson's own data: `check_reply.py ai/analysis/runs/candidate ai/analysis/recorded/compare_baseline_candidate.json`
  prints `accepted 5, rejected 0`.
- Step 6 for `n_plus_one`: a trace of `GET /api/products` with many short database spans
  (`search_tempo_traces` then `get_tempo_trace`), and the query count per request.
