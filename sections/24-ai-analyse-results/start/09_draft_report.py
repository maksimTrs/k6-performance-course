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


# ---
# The audience goes in the prompt in plain words. Without it you get an engineer's
# report: percentiles, metric names, no decision. Words a stakeholder does not use are banned by name.


# ---
# The same evidence check as every other lesson, section by section. We reuse the
# validator by presenting each section as a finding.


# ---
# Write the draft. The word DRAFT and the sign-off line are part of the file:
# a person owns the report; the model wrote a first version.
