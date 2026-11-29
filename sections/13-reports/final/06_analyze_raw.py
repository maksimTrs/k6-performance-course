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
def load_csv(path: str) -> pd.DataFrame:
    df = pd.read_csv(path, low_memory=False)
    df = df[df["metric_name"] == "http_req_duration"].copy()
    df["time"] = pd.to_datetime(df["timestamp"], unit="s")
    return df.rename(columns={"metric_value": "ms"})[["time", "ms", "name", "status", "scenario"]]


# ---
# Load the JSON output. It is NOT one JSON document: it is one JSON object per LINE.
# Lines with type "Point" are samples, lines with type "Metric" describe a metric.
# Common mistake: json.load() on the whole file. It fails on line 2.
def load_json(path: str) -> pd.DataFrame:
    opener = gzip.open if path.endswith(".gz") else open
    rows = []
    with opener(path, "rt") as fh:
        for line in fh:
            point = json.loads(line)
            if point["type"] != "Point" or point["metric"] != "http_req_duration":
                continue
            tags = point["data"].get("tags") or {}
            rows.append({
                "time": point["data"]["time"],
                "ms": point["data"]["value"],
                "name": tags.get("name"),
                "status": tags.get("status"),
                "scenario": tags.get("scenario"),
            })
    df = pd.DataFrame(rows)
    df["time"] = pd.to_datetime(df["time"], utc=True).dt.tz_localize(None)
    return df


# ---
# Question 1: percentiles per endpoint, including ones the summary did not print.
# groupby("name") splits the samples by the name tag; quantile() does the maths.
# We also count the samples: a p99 from 40 samples is the second-worst request, nothing more.
def percentiles(df: pd.DataFrame) -> pd.DataFrame:
    table = df.groupby("name")["ms"].agg(
        count="count",
        p50=lambda s: s.quantile(0.50),
        p90=lambda s: s.quantile(0.90),
        p95=lambda s: s.quantile(0.95),
        p99=lambda s: s.quantile(0.99),
        max="max",
    )
    return table.round(1)


# ---
# Question 2: what happened OVER TIME? The summary cannot answer this at all.
# resample("2s") cuts the run into 2-second buckets. For each bucket: the request rate,
# the p95, and the share of responses that were not 2xx/3xx.
def timeline(df: pd.DataFrame, bucket: str = "2s") -> pd.DataFrame:
    by_time = df.set_index("time").sort_index()
    out = pd.DataFrame({
        "rps": by_time["ms"].resample(bucket).count() / pd.Timedelta(bucket).total_seconds(),
        "p95_ms": by_time["ms"].resample(bucket).quantile(0.95),
        "error_pct": (pd.to_numeric(by_time["status"], errors="coerce") >= 400).resample(bucket).mean() * 100,
    })
    return out.round(1)


# ---
# Draw the timeline: p95 per endpoint on top, request rate and error share below.
# Two charts that share the time axis, so a spike lines up with what caused it.
def plot(df: pd.DataFrame, tl: pd.DataFrame, png: str) -> None:
    fig, (top, bottom) = plt.subplots(2, 1, figsize=(11, 6.5), sharex=True)
    for name, part in df.set_index("time").sort_index().groupby("name"):
        top.plot(part["ms"].resample("2s").quantile(0.95), marker="o", label=f"{name} p95")
    top.set_ylabel("response time p95 (ms)")
    top.set_title("k6 raw output: p95 per endpoint over time")
    top.legend()
    top.grid(alpha=0.3)
    bottom.bar(tl.index, tl["rps"], width=1.5 / 86400, color="#9ecae1", label="requests/s")
    bottom.set_ylabel("requests per second")
    errors = bottom.twinx()
    errors.plot(tl.index, tl["error_pct"], color="#d62728", marker="x", label="errors %")
    errors.set_ylabel("errors (%)")
    errors.set_ylim(0, max(5.0, float(tl["error_pct"].max()) * 1.3))
    bottom.grid(alpha=0.3)
    fig.tight_layout()
    fig.savefig(png, dpi=120)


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
