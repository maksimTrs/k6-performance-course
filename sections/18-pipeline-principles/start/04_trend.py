#!/usr/bin/env python3
"""Storing results and trends (the reading side).

Reads every run record written by 04_store_results.js, prints the trend and
writes one CSV that a spreadsheet, Jenkins or Grafana can plot.

    python3 04_trend.py results/history
"""
# --- keep
# Standard library imports and the command line. Already there, not typed.
import csv
import json
import statistics
import sys
from pathlib import Path

history_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "results/history")
FIELDS = ["finished_at", "testid", "commit", "passed", "requests_per_second", "p95_ms", "p99_ms", "error_rate"]

# ---
# Load every record and put them in time order.
# The file name is the test id, which is not a date, so sort by the timestamp
# inside the record. A broken file is skipped, not fatal: one bad run must not
# hide the history of all the good ones.


# ---
# Write the CSV. It is rebuilt from the records on every call, so it can never
# drift away from them. The records are the truth, the CSV is a view.


# ---
# Print the trend. Each run is compared with the MEDIAN of the runs before it,
# not with the single run before it. One noisy run moves a median very little,
# so one slow night does not make every later build look fast.
