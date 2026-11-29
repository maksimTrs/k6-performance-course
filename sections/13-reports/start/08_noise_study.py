#!/usr/bin/env python3
"""Is the difference real? Run-to-run noise and repeat runs

Step 1: run the SAME test 5 times and look at how much the numbers move on their own.
Step 2: run a candidate 5 times and ask: is the gap bigger than that noise?

    python3 08_noise_study.py run  --label baseline  --runs 5
    python3 08_noise_study.py run  --label candidate --runs 5 --env CHECKOUT_DELAY=0.105
    python3 08_noise_study.py compare baseline candidate --metric "http_req_duration{name:checkout}" --stat "p(95)"

Results go to ../samples/noise/<label>-<n>.json (k6 --summary-export files).
"""

# --- keep
# Imports and settings. Already in the file, not typed on camera.
import argparse
import itertools
import json
import statistics
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "samples" / "noise"
SCRIPT = "01_reading_results.js"


# ---
# Run k6 N times, one after the other, never in parallel: parallel runs would
# disturb each other and we would be measuring our own noise.
# Each run writes its summary to its own file.
# Trap: do not add --summary-mode=disabled to keep the terminal quiet.
# "disabled" also switches off --summary-export, and you get no file at all.


# ---
# Read one statistic from every run of a label: five files in, five numbers out.


# ---
# Describe the spread of one set of runs.
# CV (coefficient of variation) = standard deviation / mean, in percent.
# It is the "noise level" of the test: a CV of 3 % means a 3 % change proves nothing.


# ---
# The statistical check: a permutation test. No formula to trust, only counting.
# Idea: if the two builds are really the same, the labels "baseline" and "candidate"
# are meaningless, so shuffling them should often give a gap as big as the one we saw.
# We try EVERY way to split the 10 numbers into two groups of 5 (252 ways) and count
# how many splits give a gap at least as large. That share is the p-value.


# ---
# Put it together and say it in plain words. Two conditions for "real":
# the p-value is small (the gap is unlikely to be luck), AND the gap is bigger than
# the noise level, so it is worth someone's time.
# With 5 runs each the smallest possible p-value is 2/252 = 0.008.
# With 3 runs each it is 2/20 = 0.1: three runs can never prove anything at 5 %.


# --- keep
# Plumbing (arguments, printing). Already in the file, not typed on camera.
def main() -> int:
    parser = argparse.ArgumentParser(description="Repeat-run noise study for k6")
    sub = parser.add_subparsers(dest="command", required=True)
    r = sub.add_parser("run", help="run the test several times")
    r.add_argument("--label", required=True)
    r.add_argument("--runs", type=int, default=5)
    r.add_argument("--env", action="append", default=[], help="KEY=VALUE passed to k6 with -e (repeatable)")
    c = sub.add_parser("compare", help="compare two labels")
    c.add_argument("baseline")
    c.add_argument("candidate")
    c.add_argument("--metric", default="http_req_duration")
    c.add_argument("--stat", default="p(95)")
    args = parser.parse_args()
    if args.command == "run":
        run_many(args.label, args.runs, args.env)
        return 0
    return compare(args.baseline, args.candidate, args.metric, args.stat)


if __name__ == "__main__":
    sys.exit(main())
