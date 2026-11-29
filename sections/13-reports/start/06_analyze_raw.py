#!/usr/bin/env python3
"""Raw JSON and CSV output; analysing with Python

The summary gives you ONE number per metric for the whole run. The raw output gives
you EVERY sample with its timestamp and tags, so you can ask your own questions.

Make the data (from this folder):
    k6 run --out json=../samples/raw.json.gz --out csv=../samples/raw.csv.gz -e ERROR_EVERY=20 01_reading_results.js
Analyse it:
    python3 06_analyze_raw.py ../samples/raw.csv.gz --png ../samples/timeline.png
    python3 06_analyze_raw.py ../samples/raw.json.gz          # same result from the JSON file
"""

# --- keep
# Imports and settings. Already in the file, not typed on camera.
import argparse
import gzip
import json
import sys

import matplotlib

matplotlib.use("Agg")  # draw to a file, no window needed (works on a server)
import matplotlib.pyplot as plt
import pandas as pd


# ---
# Load the CSV output. One row per sample: metric_name, timestamp (seconds), metric_value,
# then one column per tag (name, status, scenario, group...). pandas reads .gz directly.
# The CSV timestamp is in whole seconds. Need finer? Set K6_CSV_TIME_FORMAT=rfc3339_nano.
# We keep only the request duration samples and turn the timestamp into a real time.


# ---
# Load the JSON output. It is NOT one JSON document: it is one JSON object per LINE.
# Lines with type "Point" are samples, lines with type "Metric" describe a metric.
# Common mistake: json.load() on the whole file. It fails on line 2.


# ---
# Question 1: percentiles per endpoint, including ones the summary did not print.
# groupby("name") splits the samples by the name tag; quantile() does the maths.
# We also count the samples: a p99 from 40 samples is the second-worst request, nothing more.


# ---
# Question 2: what happened OVER TIME? The summary cannot answer this at all.
# resample("2s") cuts the run into 2-second buckets. For each bucket: the request rate,
# the p95, and the share of responses that were not 2xx/3xx.


# ---
# Draw the timeline: p95 per endpoint on top, request rate and error share below.
# Two charts that share the time axis, so a spike lines up with what caused it.


# --- keep
# Plumbing (arguments, printing). Already in the file, not typed on camera.
def main() -> int:
    parser = argparse.ArgumentParser(description="Percentiles and a timeline from k6 raw output")
    parser.add_argument("raw", help="k6 --out csv=... or --out json=... file (.gz is fine)")
    parser.add_argument("--png", help="write the timeline chart to this PNG file")
    args = parser.parse_args()

    df = load_json(args.raw) if ".json" in args.raw else load_csv(args.raw)
    if df.empty:
        print("no http_req_duration samples found", file=sys.stderr)
        return 1
    print(f"{len(df)} request samples from {df['time'].min()} to {df['time'].max()}\n")
    print("Percentiles per endpoint (ms):")
    print(percentiles(df).to_string(), "\n")
    tl = timeline(df)
    print("Timeline, 2 s buckets:")
    print(tl.to_string())
    if args.png:
        plot(df, tl, args.png)
        print(f"\nchart written to {args.png}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
