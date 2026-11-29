#!/usr/bin/env python3
"""Compare a k6 summary.json with a baseline summary.json.

Exit code 0 = no regression, 1 = regression, 2 = bad input.

    python3 ci/scripts/compare_baseline.py \
        --baseline ci/baselines/smoke.json --current results/summary.json \
        --max-regression 20 --min-abs-ms 20 --markdown results/compare.md

Both files are the summary.json written by ci/tests/lib/report.js.

Two rules keep this gate from flaking:
  * a metric fails only if it is BOTH more than --max-regression percent worse
    AND more than --min-abs-ms milliseconds worse. On a fast endpoint 2 ms -> 3 ms
    is "50% slower" and means nothing.
  * the error rate is compared as an absolute difference (--max-error-increase),
    because a percent change from 0 is undefined.
"""
import argparse
import json
import sys

# (label, metric name, stat, unit). Lower is better for all of them.
TIMINGS = [
    ("p95", "http_req_duration", "p(95)"),
    ("p90", "http_req_duration", "p(90)"),
    ("avg", "http_req_duration", "avg"),
]


def load(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, json.JSONDecodeError) as err:
        print(f"compare_baseline: cannot read {path}: {err}", file=sys.stderr)
        sys.exit(2)


def stat(summary, metric, name):
    try:
        return float(summary["metrics"][metric]["values"][name])
    except (KeyError, TypeError, ValueError):
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--baseline", required=True)
    ap.add_argument("--current", required=True)
    ap.add_argument("--max-regression", type=float, default=20.0, help="percent")
    ap.add_argument("--min-abs-ms", type=float, default=20.0, help="ignore smaller absolute changes")
    ap.add_argument("--max-error-increase", type=float, default=0.005, help="absolute, 0.005 = 0.5 points")
    ap.add_argument("--markdown", help="also write the table to this file")
    args = ap.parse_args()

    base, cur = load(args.baseline), load(args.current)
    rows, failed = [], []

    for label, metric, name in TIMINGS:
        b, c = stat(base, metric, name), stat(cur, metric, name)
        if b is None or c is None:
            rows.append((label, b, c, "n/a", "skipped"))
            continue
        diff = c - b
        pct = (diff / b * 100.0) if b > 0 else 0.0
        bad = pct > args.max_regression and diff > args.min_abs_ms
        rows.append((f"{label} (ms)", f"{b:.2f}", f"{c:.2f}", f"{pct:+.1f}%", "REGRESSION" if bad else "ok"))
        if bad:
            failed.append(label)

    b, c = stat(base, "http_req_failed", "rate"), stat(cur, "http_req_failed", "rate")
    if b is not None and c is not None:
        bad = (c - b) > args.max_error_increase
        rows.append(("error rate", f"{b:.4f}", f"{c:.4f}", f"{(c - b):+.4f}", "REGRESSION" if bad else "ok"))
        if bad:
            failed.append("error rate")

    head = f"baseline commit `{base.get('commit') or 'unknown'}` vs current `{cur.get('commit') or 'unknown'}`"
    lines = [
        "<!-- k6-baseline -->",
        "### k6 baseline comparison: " + ("REGRESSION" if failed else "no regression"),
        "",
        head,
        "",
        "| metric | baseline | current | change | result |",
        "|---|---:|---:|---:|---|",
    ]
    lines += [f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} |" for r in rows]
    lines += ["", f"limits: +{args.max_regression:g}% and +{args.min_abs_ms:g} ms, error rate +{args.max_error_increase:g}"]
    text = "\n".join(lines) + "\n"

    print(text)
    if args.markdown:
        with open(args.markdown, "w", encoding="utf-8") as fh:
            fh.write(text)

    if failed:
        print("compare_baseline: regression in " + ", ".join(failed), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
