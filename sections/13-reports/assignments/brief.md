# Practice 13: from a run to a decision

This section has a quiz, not a graded assignment. This is an optional practice task that strings the lessons
together. Time: about 30 minutes. Solution: `solution.sh` (run it from this folder).

## The situation
A developer says: "My change makes checkout a bit slower, about 5 %. Is that OK to merge?"
The two builds are simulated with one knob of this section's workload:
baseline = `CHECKOUT_DELAY=0.10`, candidate = `CHECKOUT_DELAY=0.105`.

## What to do
1. Run the baseline once with `04_handle_summary.js` and keep `summary.json` and `junit.xml`.
2. Run the candidate once with `--summary-export`, and compare the two with `07_compare_runs.py`.
   Write down the verdict.
3. Now do it properly: 5 baseline runs and 5 candidate runs with `08_noise_study.py run`, then
   `08_noise_study.py compare` on `http_req_duration{name:checkout}` `p(95)`.
4. Produce the one-page manager report for the baseline run (HTML and PDF).
5. Answer in two sentences: is the 5 % real, and would you block the merge?

## Check yourself
- Step 2 and step 3 can disagree. If they do, which one do you trust, and why?
- Your manager report must fit on one page and must not contain the word "percentile".
