#!/usr/bin/env python3
"""The one-page report for managers (template)

Fills 09_manager_report.template.html from a real k6 run and prints it to PDF.
A manager reads three things: are we OK, what does it mean for users, what do you need from me.
Everything else stays in the engineer's report.

    k6 run -e ERROR_EVERY=20 04_handle_summary.js          # writes ../samples/summary.json
    python3 06_analyze_raw.py ../samples/raw.csv.gz --png ../samples/timeline.png   # optional chart
    python3 09_manager_report.py ../samples/summary.json --title "QuickPizza checkout" \
        --chart ../samples/timeline.png --out ../samples/manager-report.html --pdf
"""

# --- keep
# Imports and settings. Already in the file, not typed on camera.
import argparse
import base64
import datetime as dt
import json
import shutil
import subprocess
import sys
from pathlib import Path
from string import Template

HERE = Path(__file__).resolve().parent

# ---
# Plain-language names for the thresholds. A manager does not read
# "http_req_duration{name:checkout} p(95)<250". They read "Checkout responds quickly".
# Anything not listed here falls back to the technical name.


# --- keep
# Format a measured value the way a person says it: milliseconds without decimals,
# rates as a percentage. The metric type tells us which one we have.
def human(metric: dict, key: str) -> str:
    value = metric["values"][key]
    if metric["type"] == "rate":
        return f"{value * 100:.2f} %"
    if metric.get("contains") == "time":
        return f"{value:.0f} ms" if value < 10000 else f"{value / 1000:.1f} s"
    return f"{value:.2f}"


# --- keep
# The limit in plain words: "p(95)<400" becomes "under 400 ms", "rate<0.01" becomes "under 1 %".
def plain_limit(metric: dict, expression: str) -> str:
    sign = "<" if "<" in expression else ">"
    number = float(expression.split(sign)[1].lstrip("="))
    word = "under" if sign == "<" else "over"
    if metric["type"] == "rate":
        return f"{word} {number * 100:g} %"
    return f"{word} {number:g} ms" if metric.get("contains") == "time" else f"{word} {number:g}"


# ---
# One table row per threshold: the target in plain words, the limit, what we measured.
# The expression looks like "p(95)<400" or "rate<0.01": the part before the
# comparison sign is the statistic we must look up in the values.


# ---
# The findings are generated from the numbers, never typed by hand, so the page
# cannot say "all good" above a table that says otherwise.
# Each finding is one sentence about USERS, not about metrics.


# ---
# Fill the template. string.Template replaces $name placeholders and nothing else,
# so the HTML stays a normal file a designer can edit.
# The chart is embedded as base64, so the report is ONE file.


# ---
# HTML to PDF with the browser you already have: headless Chrome prints the page.
# No extra library. The @page rule in the template sets A4 and the margins.


# --- keep
# Plumbing (arguments, printing). Already in the file, not typed on camera.
def main() -> int:
    parser = argparse.ArgumentParser(description="One-page manager report from a k6 handleSummary JSON")
    parser.add_argument("summary", help="summary.json written by handleSummary (04_handle_summary.js)")
    parser.add_argument("--title", default="Shop API")
    parser.add_argument("--environment", default="local test environment")
    parser.add_argument("--load", default="5 concurrent users for 25 seconds")
    parser.add_argument("--scope", default="browse, order and checkout through the API")
    parser.add_argument("--k6-version", default="2.4.0")
    parser.add_argument("--chart", help="PNG from 06_analyze_raw.py")
    parser.add_argument("--out", default="../samples/manager-report.html")
    parser.add_argument("--pdf", action="store_true", help="also print the HTML to PDF with headless Chrome")
    args = parser.parse_args()

    with open(args.summary) as fh:
        summary = json.load(fh)
    out = Path(args.out)
    out.write_text(build(summary, args))
    print(f"wrote {out}")
    if args.pdf:
        pdf = to_pdf(out)
        if pdf:
            print(f"wrote {pdf}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
