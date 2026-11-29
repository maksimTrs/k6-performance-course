#!/usr/bin/env python3
"""Comparing two runs: baseline vs candidate

Reads two k6 JSON summaries and prints a table and a verdict.
Works with the file from `--summary-export=` and with the JSON that 04_handle_summary.js's
handleSummary writes (both have the same "metrics" section).

Make two runs (from this folder), the second one with a slower checkout:
    k6 run --quiet --summary-export=../samples/baseline.json 01_reading_results.js
    k6 run --quiet --summary-export=../samples/candidate.json -e CHECKOUT_DELAY=0.13 01_reading_results.js
Compare:
    python3 07_compare_runs.py ../samples/baseline.json ../samples/candidate.json --md ../samples/compare.md
Exit code: 0 = no regression, 1 = regression (use it as a pipeline gate).
"""

# --- keep
# Imports and settings. Already in the file, not typed on camera.
import argparse
import json
import sys

# ---
# What we compare, and which direction is "worse".
# Each row: label, metric name, the key of the value, whether HIGHER is worse,
# and the smallest absolute change we care about (in the row's own unit).
# Throughput is the only one where lower is worse.
# Tagged sub-metrics exist in the summary only if the script has a threshold on them.
# No "median of all requests" row: our traffic is a mix of a 1 ms, a 70 ms and a 100 ms
# endpoint, so the overall median jumps between two of them from run to run. Compare per endpoint.
ROWS = [
    ("all requests p95 (ms)", "http_req_duration", "p(95)", True, 5.0),
    ("quotes p95 (ms)", "http_req_duration{name:quotes}", "p(95)", True, 5.0),
    ("pizza p95 (ms)", "http_req_duration{name:pizza}", "p(95)", True, 5.0),
    ("checkout p95 (ms)", "http_req_duration{name:checkout}", "p(95)", True, 5.0),
    ("error rate (%)", "http_req_failed", "rate", True, 0.1),
    ("throughput (req/s)", "http_reqs", "rate", False, 0.5),
]


# ---
# Read one value from a summary. Two layouts exist:
# --summary-export puts the numbers directly under the metric,
# handleSummary data puts them under "values". We accept both.
# http_req_failed has a "value" key in --summary-export and a "rate" key in handleSummary.
def value(summary: dict, metric: str, key: str):
    m = summary.get("metrics", {}).get(metric)
    if m is None:
        return None
    numbers = m.get("values", m)
    if metric == "http_req_failed":
        v = numbers.get("rate", numbers.get("value"))
        return None if v is None else v * 100
    return numbers.get(key)


# ---
# The rule that turns two numbers into a word.
# A change smaller than the tolerance is "same": two runs of the SAME build never
# give the same number, so a tolerance of 0 would fail every pipeline.
# Tiny absolute changes are ignored too: 1 ms -> 2 ms is +100 % and means nothing.
# An error rate that starts at 0 has no percentage, so there the absolute change decides.
def judge(base: float, cand: float, higher_is_worse: bool, tolerance_pct: float, min_abs: float):
    delta = cand - base
    pct = (delta / base * 100) if base else (0.0 if delta == 0 else float("inf"))
    if abs(delta) < min_abs or abs(pct) < tolerance_pct:
        return pct, "same"
    worse = delta > 0 if higher_is_worse else delta < 0
    return pct, "WORSE" if worse else "better"


# ---
# Build the table. One line per metric: baseline, candidate, change, verdict.
def compare(base: dict, cand: dict, tolerance_pct: float):
    lines, regressions = [], []
    for label, metric, key, higher_is_worse, min_abs in ROWS:
        b, c = value(base, metric, key), value(cand, metric, key)
        if b is None or c is None:
            lines.append((label, "-", "-", "-", "no data"))
            continue
        pct, verdict = judge(b, c, higher_is_worse, tolerance_pct, min_abs)
        if verdict == "WORSE":
            regressions.append(label)
        lines.append((label, f"{b:.2f}", f"{c:.2f}", f"{pct:+.1f}%", verdict))
    return lines, regressions


# --- keep
# Plumbing (arguments, printing). Already in the file, not typed on camera.
def render(lines, regressions, tolerance_pct, markdown=False) -> str:
    head = ("metric", "baseline", "candidate", "change", "verdict")
    if markdown:
        out = ["| " + " | ".join(head) + " |", "|---|---:|---:|---:|---|"]
        out += ["| " + " | ".join(row) + " |" for row in lines]
    else:
        widths = [max(len(str(r[i])) for r in [head] + lines) for i in range(5)]
        fmt = "  ".join("{:<%d}" % widths[0] if i == 0 else "{:>%d}" % widths[i] for i in range(5))
        out = [fmt.format(*head), fmt.format(*["-" * w for w in widths])] + [fmt.format(*row) for row in lines]
    verdict = (
        f"VERDICT: REGRESSION in {len(regressions)} metric(s): {', '.join(regressions)}"
        if regressions
        else f"VERDICT: no regression (tolerance {tolerance_pct:g} %)"
    )
    return "\n".join(out) + "\n\n" + verdict + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Compare two k6 summary JSON files")
    parser.add_argument("baseline")
    parser.add_argument("candidate")
    parser.add_argument("--tolerance", type=float, default=10.0, help="percent change treated as noise (default 10)")
    parser.add_argument("--md", help="also write the table as Markdown to this file")
    args = parser.parse_args()

    with open(args.baseline) as fh:
        base = json.load(fh)
    with open(args.candidate) as fh:
        cand = json.load(fh)
    lines, regressions = compare(base, cand, args.tolerance)
    print(render(lines, regressions, args.tolerance))
    if args.md:
        with open(args.md, "w") as fh:
            fh.write(f"## k6: baseline vs candidate\n\n{render(lines, regressions, args.tolerance, markdown=True)}")
    return 1 if regressions else 0


if __name__ == "__main__":
    sys.exit(main())
