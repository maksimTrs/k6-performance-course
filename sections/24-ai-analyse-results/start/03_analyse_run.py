#!/usr/bin/env python3
# First analysis: the plain-language summary.
# Pack in, model, evidence check, markdown out.
#   python3 sections/24-ai-analyse-results/final/03_analyse_run.py ai/analysis/runs/candidate          (offline)
#   python3 sections/24-ai-analyse-results/final/03_analyse_run.py ai/analysis/runs/candidate --live   (needs ANTHROPIC_API_KEY)
import json
import pathlib
import sys

# --- keep
# llm.ask_json hides the provider: AI_PROVIDER=fake replays a recorded reply,
# --live calls the Anthropic API with model claude-opus-5-5 and a JSON schema.
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "analysis"))
import llm  # noqa: E402
import packlib  # noqa: E402

run_dir = pathlib.Path(next((a for a in sys.argv[1:] if not a.startswith("--")), "ai/analysis/runs/candidate"))
pack_text = (run_dir / "pack.json").read_text()
pack = json.loads(pack_text)
schema = json.loads((ROOT / "ai/analysis/findings.schema.json").read_text())

# ---
# The system prompt is the contract. It says who reads the answer, what counts as
# evidence, and what the model must refuse to do. Short sentences, no "please be careful".


# ---
# The user message is the pack itself, nothing else. The instruction lives in the
# system prompt so the same prompt works for every run.


# ---
# One call. The label picks the recorded reply in offline mode.


# ---
# Never print the reply as it came. Check it first, keep what survives.


# ---
# Save both forms: JSON for the next tool (PR comment, report), markdown for people.
# The exit code tells a pipeline whether the analysis itself can be trusted.
