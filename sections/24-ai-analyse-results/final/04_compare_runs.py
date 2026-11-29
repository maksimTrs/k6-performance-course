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
differences = []
for name, on in cand["environment"]["faults"].items():
    if on != base["environment"]["faults"].get(name):
        differences.append(f"fault {name}: baseline {base['environment']['faults'].get(name)}, candidate {on}")
for key in ("load_generator", "target"):
    if base["environment"][key] != cand["environment"][key]:
        differences.append(f"{key} differs")
for key in ("k6_version", "script"):
    if base["run"][key] != cand["run"][key]:
        differences.append(f"{key}: {base['run'][key]} vs {cand['run'][key]}")

# ---
# The rules for "changed". Two conditions, both needed, for latency:
# at least 20 percent AND at least 20 ms. Percent alone calls 1 ms -> 2 ms a
# 100 percent regression. Milliseconds alone ignores a fast endpoint that doubled.
# Fewer than 30 samples: we refuse to judge.
REL, ABS_MS, MIN_SAMPLES = 20.0, 20.0, 30


def judge(metric, stat, b, c, samples):
    change = round((c - b) / b * 100, 1) if b else (0.0 if c == b else 999.9)
    if stat in ("med", "p(95)", "p(99)"):
        if samples < MIN_SAMPLES:
            verdict = "too_few_samples"
        elif change >= REL and c - b >= ABS_MS:
            verdict = "regression"
        elif change <= -REL and b - c >= ABS_MS:
            verdict = "improvement"
        else:
            verdict = "same"
    elif metric == "http_req_failed":
        verdict = "regression" if c - b >= 0.005 else "improvement" if b - c >= 0.005 else "same"
    else:  # throughput: fewer requests per second is worse
        verdict = "regression" if change <= -10 else "improvement" if change >= 10 else "same"
    return change, verdict


# ---
# Build the comparison table. Only metrics present in BOTH runs, only the stats we gate on.
rows = []
for metric in sorted(set(base["metrics"]) & set(cand["metrics"])):
    b_row, c_row = base["metrics"][metric], cand["metrics"][metric]
    if metric.startswith("http_req_duration") and "expected_response" not in metric:
        stats = ["med", "p(95)"]
    elif metric in ("http_req_failed", "http_reqs"):
        stats = ["rate"]
    else:
        continue
    for stat in stats:
        samples = min(b_row.get("count", 10**9), c_row.get("count", 10**9)) if stat != "rate" else 10**9
        change, verdict = judge(metric, stat, b_row[stat], c_row[stat], samples)
        rows.append({"metric": metric, "stat": stat, "baseline": b_row[stat], "candidate": c_row[stat],
                     "change_pct": change, "verdict": verdict})

# ---
# This table is the regression detector. It is deterministic: same two runs, same answer,
# no model involved. A pipeline can gate on it today.
regressions = [r for r in rows if r["verdict"] == "regression"]
print(f"{'metric':62} {'stat':6} {'base':>9} {'cand':>9} {'change':>8}  verdict")
for r in rows:
    print(f"{r['metric'][:62]:62} {r['stat']:6} {r['baseline']:>9} {r['candidate']:>9} {r['change_pct']:>7}%  {r['verdict']}")
print(f"\nnot comparable because: {differences or 'nothing found'}")

# ---
# Now the model. It gets the finished table and may only cite rows from it:
#   comparison/<metric>/<stat>/<baseline|candidate|change_pct|verdict>
# Its job is wording and grouping (one cause, six symptoms), not detection.
comparison_pack = {"run": cand["run"], "environment": cand["environment"], "baseline_run": base["run"],
                   "metrics": cand["metrics"], "thresholds": cand["thresholds"], "checks": cand["checks"],
                   "comparison": rows, "not_comparable": differences}
(cand_dir / "comparison.json").write_text(json.dumps(comparison_pack, indent=1) + "\n")
SYSTEM = """You explain a comparison of two k6 runs (baseline, candidate) to the team that owns the service.
The comparison table was computed by code and is correct. Do not recompute or re-judge it.
Cite rows as comparison/<metric>/<stat>/<baseline|candidate|change_pct|verdict>, and
environment/faults/<name> for environment facts. Every number you write must be a cited value.
Group symptoms that move together. If not_comparable is not empty, say so first.
Do not state a root cause; say what would confirm one. The verdict follows the candidate's thresholds."""
schema = json.loads((ROOT / "ai/analysis/findings.schema.json").read_text())
reply, info = llm.ask_json(SYSTEM, "Comparison pack:\n" + json.dumps(comparison_pack, separators=(",", ":")),
                           schema, label="compare_baseline_candidate")
accepted, rejected, problems = packlib.validate_findings(comparison_pack, reply)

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
