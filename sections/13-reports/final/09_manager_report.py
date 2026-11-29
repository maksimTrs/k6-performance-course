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
PLAIN = {
    "http_req_failed": "Requests succeed",
    "http_req_duration": "Requests respond quickly (95 % of them)",
    "http_req_duration{name:quotes}": "Browsing responds quickly",
    "http_req_duration{name:pizza}": "Ordering responds quickly",
    "http_req_duration{name:checkout}": "Checkout responds quickly",
    "checks": "Responses are correct",
}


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
def slo_rows(summary: dict) -> tuple[str, int, int]:
    rows, failed, total = [], 0, 0
    for name, metric in summary["metrics"].items():
        for expression, result in (metric.get("thresholds") or {}).items():
            total += 1
            failed += 0 if result["ok"] else 1
            stat = expression.replace(" ", "").split("<")[0].split(">")[0].split("=")[0]
            measured = human(metric, stat) if stat in metric["values"] else "-"
            mark = '<span class="ok">Met</span>' if result["ok"] else '<span class="bad">Missed</span>'
            rows.append(
                f"<tr><td>{PLAIN.get(name, name)}</td><td class='num'>{plain_limit(metric, expression)}</td>"
                f"<td class='num'>{measured}</td><td>{mark}</td></tr>"
            )
    return "\n    ".join(rows), failed, total


# ---
# The findings are generated from the numbers, never typed by hand, so the page
# cannot say "all good" above a table that says otherwise.
# Each finding is one sentence about USERS, not about metrics.
def findings(summary: dict) -> tuple[list[str], list[str]]:
    m = summary["metrics"]
    said, todo = [], []
    error_pct = m["http_req_failed"]["values"]["rate"] * 100
    p95 = m["http_req_duration"]["values"]["p(95)"]
    if error_pct >= 1:
        said.append(f"About {round(error_pct)} in every 100 requests failed. At this load some customers could not finish.")
        todo.append("Do not release until the failing requests are explained. Engineering needs time to trace them.")
    else:
        said.append("Almost no requests failed: customers could complete what they started.")
    said.append(f"19 out of 20 requests were answered within {p95:.0f} ms, which feels instant to a user.")
    slowest = max(
        ((n, v) for n, v in m.items() if n.startswith("http_req_duration{name:")),
        key=lambda item: item[1]["values"]["p(95)"],
        default=None,
    )
    if slowest:
        said.append(f"The slowest step is \"{PLAIN.get(slowest[0], slowest[0]).split(' ')[0].lower()}\" "
                    f"({slowest[1]['values']['p(95)']:.0f} ms). It is the first place to look if traffic grows.")
    if not todo:
        todo.append("No action needed for this load level. Repeat the test before the next large release.")
    todo.append("This test used the load stated above. It says nothing about higher traffic: plan a stress test for that.")
    return said, todo


# ---
# Fill the template. string.Template replaces $name placeholders and nothing else,
# so the HTML stays a normal file a designer can edit.
# The chart is embedded as base64, so the report is ONE file.
def build(summary: dict, args) -> str:
    m = summary["metrics"]
    rows, failed, total = slo_rows(summary)
    said, todo = findings(summary)
    chart = ""
    if args.chart and Path(args.chart).exists():
        data = base64.b64encode(Path(args.chart).read_bytes()).decode()
        chart = f'<h2>The test over time</h2><img alt="timeline" src="data:image/png;base64,{data}">'
    passed = failed == 0
    return Template((HERE / "09_manager_report.template.html").read_text()).substitute(
        title=args.title,
        date=dt.date.today().strftime("%d %B %Y"),
        environment=args.environment,
        load=args.load,
        k6_version=args.k6_version,
        verdict_class="pass" if passed else "fail",
        verdict="PASS: all targets met" if passed else f"FAIL: {failed} of {total} targets missed",
        headline=said[0],
        p95=f"{m['http_req_duration']['values']['p(95)']:.0f} ms",
        error_rate=f"{m['http_req_failed']['values']['rate'] * 100:.2f} %",
        throughput=f"{m['http_reqs']['values']['rate']:.0f} /s",
        requests=f"{m['http_reqs']['values']['count']:,}",
        slo_rows=rows,
        chart_block=chart,
        findings="".join(f"<li>{s}</li>" for s in said[1:]),
        recommendations="".join(f"<li>{s}</li>" for s in todo),
        source=Path(args.summary).name,
        scope=args.scope,
    )


# ---
# HTML to PDF with the browser you already have: headless Chrome prints the page.
# No extra library. The @page rule in the template sets A4 and the margins.
def to_pdf(html_path: Path) -> Path | None:
    chrome = next((c for c in ("google-chrome", "chromium", "chromium-browser", "chrome") if shutil.which(c)), None)
    if chrome is None:
        print("Chrome not found: open the HTML and use Print > Save as PDF", file=sys.stderr)
        return None
    pdf = html_path.with_suffix(".pdf")
    subprocess.run(
        [chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer",
         f"--print-to-pdf={pdf}", html_path.resolve().as_uri()],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    return pdf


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
