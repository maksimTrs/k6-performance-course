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


# ---
# Step 2: the verdict is computed, never asked for. A model that is asked
# "did it pass?" will sometimes be kind. Arithmetic is not kind.


# ---
# Step 3: the prompt. The model must refer to numbers as {placeholders}
# with the names from the facts pack. It never types a digit itself, so it
# cannot get a digit wrong.


# ---
# Step 4: check the draft like you would check a junior's draft.
# (a) every placeholder must exist in the facts pack, (b) no digit typed by
# the model survives outside a placeholder (the one allowed phrase aside).
# Anything else is rejected, loudly.


# ---
# Step 5: the report. Verdict first, then the table (built by the script),
# then the checked sentences, then what was NOT tested. A report that hides
# its limits is the one that gets you blamed later.
