# Solution notes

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
