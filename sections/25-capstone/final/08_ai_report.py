#!/usr/bin/env python3
# Capstone: the AI-assisted report and the checklist
# Run:  python3 08_ai_report.py ../../../capstone/results/after.json            offline, recorded reply
#       python3 08_ai_report.py ../../../capstone/results/after.json --live     real model (needs your own key)
# Rule of this lesson: the model writes SENTENCES, the script supplies every NUMBER.

# --- keep
# Setup that is not typed on camera.
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "analysis"))
import llm  # noqa: E402  (the helper from the AI analysis section: fake provider by default, --live for a real model)

args = [a for a in sys.argv[1:] if not a.startswith("--")]
summary = json.loads(pathlib.Path(args[0]).read_text())["metrics"]
slos = json.loads((ROOT / "capstone" / "slos.json").read_text())
RECORDED = ROOT / "capstone" / "recorded" / "report_capstone.json"

# ---
# Step 1: the facts pack. A short, flat dictionary of named values taken
# from the summary file and the SLO file. This is ALL the model gets to
# see, and the only place numbers may come from.
failed = summary["http_req_failed"]
facts = {
    "requests_total": summary["http_reqs"]["count"],
    "requests_per_second": round(summary["http_reqs"]["rate"], 1),
    "error_percent": round(100 * failed.get("value", failed.get("rate", 0)), 2),
    "error_limit_percent": 100 * slos["error_rate_max"],
    "dropped_iterations": summary.get("dropped_iterations", {}).get("count", 0),
}
rows = []
for slo in slos["slos"]:
    metric = summary.get("http_req_duration{name:%s}" % slo["request"])
    measured = round(metric["p(95)"], 1) if metric else None
    key = re.sub(r"[^a-z]+", "_", slo["request"].lower()).strip("_")
    facts[key + "_ms"] = measured
    facts[key + "_limit_ms"] = slo["p95_ms"]
    rows.append((slo["id"], slo["request"], slo["p95_ms"], measured, measured is not None and measured < slo["p95_ms"]))

# ---
# Step 2: the verdict is computed, never asked for. A model that is asked
# "did it pass?" will sometimes be kind. Arithmetic is not kind.
slo_ok = all(ok for *_, ok in rows)
errors_ok = facts["error_percent"] < facts["error_limit_percent"]
facts["verdict"] = "READY" if slo_ok and errors_ok else "NOT READY"

# ---
# Step 3: the prompt. The model must refer to numbers as {placeholders}
# with the names from the facts pack. It never types a digit itself, so it
# cannot get a digit wrong.
SYSTEM = """You draft a one-page load test report for a shop owner who decides about a sale.
Plain words, short sentences. Do not use: p95, percentile, threshold, VU, latency, throughput.
Say "19 out of 20 requests" for a 95th percentile.
NEVER write a number. Refer to values only as {name} using the names in the facts pack.
The single exception is the fixed phrase "19 out of 20".
Return JSON with: what_we_tested, what_we_found, what_it_means, not_tested (a list of short strings)."""
SCHEMA = {"type": "object", "additionalProperties": False,
          "required": ["what_we_tested", "what_we_found", "what_it_means", "not_tested"],
          "properties": {"what_we_tested": {"type": "string"}, "what_we_found": {"type": "string"},
                         "what_it_means": {"type": "string"}, "not_tested": {"type": "array", "items": {"type": "string"}}}}
if llm.provider() == "fake":
    recorded = json.loads(RECORDED.read_text())
    reply, source = recorded["reply"], "recorded reply (hand-written for the course, no model was called)"
else:
    reply, info = llm.ask_json(SYSTEM, "Facts pack:\n" + json.dumps(facts, indent=1), SCHEMA, label="report_capstone")
    source = "model %s" % info.get("model")

# ---
# Step 4: check the draft like you would check a junior's draft.
# (a) every placeholder must exist in the facts pack, (b) no digit typed by
# the model survives outside a placeholder (the one allowed phrase aside).
# Anything else is rejected, loudly.
problems = []
def fill(text):
    for name in re.findall(r"\{(\w+)\}", text):
        if name not in facts:
            problems.append("unknown value {%s}" % name)
    bare = re.sub(r"\{\w+\}", "", text).replace("19 out of 20", "")
    if re.search(r"\d", bare):
        problems.append("a number typed by the model: %r" % re.search(r"\S*\d\S*", bare).group(0))
    return re.sub(r"\{(\w+)\}", lambda m: str(facts.get(m.group(1), "??")), text)

# ---
# Step 5: the report. Verdict first, then the table (built by the script),
# then the checked sentences, then what was NOT tested. A report that hides
# its limits is the one that gets you blamed later.
print("# SlowShop sale readiness: %s" % facts["verdict"])
print("\n| SLO | request | limit ms | measured ms | ok |\n|---|---|---|---|---|")
for sid, request, limit, measured, ok in rows:
    print("| %s | %s | %s | %s | %s |" % (sid, request, limit, measured, "yes" if ok else "NO"))
print("\nFailed requests: %s%% (limit %s%%). Requests sent: %s." % (facts["error_percent"], facts["error_limit_percent"], facts["requests_total"]))
for title, key in (("What we tested", "what_we_tested"), ("What we found", "what_we_found"), ("What it means", "what_it_means")):
    print("\n## %s\n%s" % (title, fill(reply[key])))
print("\n## Not tested\n" + "\n".join("- " + fill(item) for item in reply["not_tested"]))
print("\n---\nText source: %s. Numbers: the k6 summary file. Draft problems found: %s" % (source, problems or "none"))
sys.exit(1 if problems else 0)
