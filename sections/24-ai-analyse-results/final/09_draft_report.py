#!/usr/bin/env python3
# Drafting the stakeholder report.
# Same facts, different reader: a product owner who has two minutes and no Grafana login.
#   python3 sections/24-ai-analyse-results/final/09_draft_report.py ai/analysis/runs/candidate [--live]
import json
import pathlib
import sys

# --- keep
# Inputs are the checked outputs of the earlier lessons; nothing here reads raw results.
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "analysis"))
import llm  # noqa: E402
import packlib  # noqa: E402

run_dir = pathlib.Path(next((a for a in sys.argv[1:] if not a.startswith("--")), "ai/analysis/runs/candidate"))
comparison = json.loads((run_dir / "comparison.json").read_text())
investigation = json.loads((run_dir / "investigation.json").read_text()) if (run_dir / "investigation.json").exists() else None

# ---
# The report schema IS the report template: four fixed sections, each with a sentence
# limit and its own evidence. The model fills a form; it does not design a document.
section = {"type": "object", "additionalProperties": False, "required": ["text", "evidence"], "properties": {
    "text": {"type": "string"},
    "evidence": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["ref", "value"],
                 "properties": {"ref": {"type": "string"}, "value": {"type": ["number", "string", "boolean"]}}}}}}
SCHEMA = {"type": "object", "additionalProperties": False,
          "required": ["headline", "what_we_tested", "what_we_found", "risk_to_users", "recommendation", "open_questions"],
          "properties": {"headline": {"type": "string"}, "what_we_tested": section, "what_we_found": section,
                         "risk_to_users": section, "recommendation": section,
                         "open_questions": {"type": "array", "items": {"type": "string"}}}}

# ---
# The audience goes in the prompt in plain words. Without it you get an engineer's
# report: percentiles, metric names, no decision. Words a stakeholder does not use are banned by name.
SYSTEM = """You draft a load test report for a product owner. They decide whether a release goes out.
They do not know what p95, a threshold or a virtual user is.
Write plain sentences. Say "19 out of 20 requests were answered within X ms" instead of "p95".
Never use: p95, p99, percentile, threshold, VU, latency, throughput, regression.
Sections: what_we_tested (max 2 sentences), what_we_found (max 3), risk_to_users (max 2), recommendation (max 2).
Every number must be a value you cite from the comparison pack (same reference format as before:
comparison/<metric>/<stat>/<field>, metrics/..., environment/faults/<name>, run/<field>).
The recommendation is a suggestion for a person to decide. If the cause was confirmed by the investigation
notes you may name it; otherwise say the cause is not known yet. List open questions honestly."""
USER = ("Comparison pack:\n" + json.dumps(comparison, separators=(",", ":")) +
        "\n\nInvestigation notes (conclusion only):\n" + json.dumps((investigation or {}).get("conclusion")))

reply, info = llm.ask_json(SYSTEM, USER, SCHEMA, label="report_candidate")

# ---
# The same evidence check as every other lesson, section by section. We reuse the
# validator by presenting each section as a finding.
as_findings = {"verdict": "fail" if any(not t["ok"] for t in comparison["thresholds"]) else "pass",
               "findings": [{"title": name, "claim": reply[name]["text"], "evidence": reply[name]["evidence"]}
                            for name in ("what_we_tested", "what_we_found", "risk_to_users", "recommendation")]}
accepted, rejected, _ = packlib.validate_findings(comparison, as_findings)
BANNED = ["p95", "p99", "percentile", "threshold", " vu", "latency", "throughput", "regression"]
jargon = [w.strip() for w in BANNED if any(w in reply[k]["text"].lower() for k in ("what_we_tested", "what_we_found", "risk_to_users", "recommendation"))]

# ---
# Write the draft. The word DRAFT and the sign-off line are part of the file:
# a person owns the report; the model wrote a first version.
ok = {f["title"] for f in accepted}
lines = [f"# DRAFT: {reply['headline']}", "",
         f"_Test {comparison['run']['testid']} compared with {comparison['baseline_run']['testid']}. Drafted by {packlib.source_of(info)}._", ""]
for name, title in (("what_we_tested", "What we tested"), ("what_we_found", "What we found"),
                    ("risk_to_users", "Risk to users"), ("recommendation", "Recommendation")):
    text = reply[name]["text"] if name in ok else "_[removed: this paragraph cited numbers that are not in the data]_"
    lines += [f"## {title}", "", text, ""]
lines += ["## Open questions", ""] + [f"- {q}" for q in reply["open_questions"]]
lines += ["", "---", "Reviewed and signed off by: ____________________  Date: __________"]
(run_dir / "stakeholder_report.md").write_text("\n".join(lines) + "\n")
print("\n".join(lines))
for item in rejected:
    print(f"REJECTED {item['finding']['title']}: {'; '.join(item['reasons'])}", file=sys.stderr)
if jargon:
    print(f"JARGON found: {jargon}", file=sys.stderr)
sys.exit(1 if rejected or jargon else 0)
