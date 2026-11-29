# Assignment: analyse your own run, and catch a hallucination

Time: 45 minutes. Needs SlowShop on 8081 and Python 3. No AI account is needed; with one, do step 5 as well.

1. Make two runs: `bash ai/analysis/run_test.sh mybase` and `bash ai/analysis/run_test.sh mycand n_plus_one`
   (any fault from Section 16 except `slow_supplier`, which the lessons used).
2. Build both packs with `02_build_results_pack.py`. Open `mycand/pack.json` and answer from the pack only:
   which thresholds failed, and which endpoint moved most?
3. Run `04_compare_runs.py ai/analysis/runs/mybase ai/analysis/runs/mycand`. It prints your table and saves
   `comparison.json`. In offline mode it then replays the LESSON's recorded reply, whose numbers are not yours,
   so its findings are rejected and the exit code is 2. That is the validator working; read the reasons.
4. Write the reply yourself. Copy `ai/analysis/recorded/compare_baseline_candidate.json` to
   `ai/analysis/recorded/compare_mine.json`, replace the findings with three of your own using values from
   YOUR table, and add one finding that you know is false (a cause you cannot prove, or a wrong number).
   Run `python3 sections/24-ai-analyse-results/assignments/solution/check_reply.py ai/analysis/runs/mycand ai/analysis/recorded/compare_mine.json`.
   Hand in: its output, showing three accepted findings and your false one rejected, with the reason.
5. (With a key.) Run `03_analyse_run.py ai/analysis/runs/mycand --live`. Did the model state a cause? Was any
   finding rejected? Paste the stderr lines.
6. One paragraph: what would you need to look at to prove the cause, and which tool call from lesson 24.6
   would show it?

Solution notes: `assignments/solution/notes.md`.
