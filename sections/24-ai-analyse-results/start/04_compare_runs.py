#!/usr/bin/env python3
# Comparing runs and spotting regressions.
# Arithmetic decides what changed. The model only explains the table it is given.
#   python3 sections/24-ai-analyse-results/final/04_compare_runs.py ai/analysis/runs/baseline ai/analysis/runs/candidate
import json
import pathlib
import sys

# --- keep
# Same helpers as the first analysis. Inputs are two run folders that each contain pack.json.
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "analysis"))
import llm  # noqa: E402
import packlib  # noqa: E402

args = [a for a in sys.argv[1:] if not a.startswith("--")]
base_dir = pathlib.Path(args[0] if args else "ai/analysis/runs/baseline")
cand_dir = pathlib.Path(args[1] if len(args) > 1 else "ai/analysis/runs/candidate")
base, cand = packlib.load(base_dir / "pack.json"), packlib.load(cand_dir / "pack.json")

# ---
# First question, before any number: are the two runs comparable?
# Different faults, a different load generator or a different k6 version can each
# explain a difference by themselves. We list them; we do not hide them.


# ---
# The rules for "changed". Two conditions, both needed, for latency:
# at least 20 percent AND at least 20 ms. Percent alone calls 1 ms -> 2 ms a
# 100 percent regression. Milliseconds alone ignores a fast endpoint that doubled.
# Fewer than 30 samples: we refuse to judge.


# ---
# Build the comparison table. Only metrics present in BOTH runs, only the stats we gate on.


# ---
# This table is the regression detector. It is deterministic: same two runs, same answer,
# no model involved. A pipeline can gate on it today.


# ---
# Now the model. It gets the finished table and may only cite rows from it:
#   comparison/<metric>/<stat>/<baseline|candidate|change_pct|verdict>
# Its job is wording and grouping (one cause, six symptoms), not detection.


# --- keep
# Save the checked explanation next to the candidate run (the table was saved above, before the model).
markdown = packlib.to_markdown(reply, accepted, rejected, problems,
                               title=f"{cand['run']['testid']} compared with {base['run']['testid']}",
                               source=packlib.source_of(info))
(cand_dir / "comparison.md").write_text(markdown)
print("\n" + markdown)
for item in rejected:
    print(f"REJECTED {item['finding']['title']}: {'; '.join(item['reasons'])}", file=sys.stderr)
sys.exit(2 if rejected or problems else 1 if regressions else 0)
