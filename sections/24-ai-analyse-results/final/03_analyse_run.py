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
SYSTEM = """You analyse one k6 load test run for an engineering team.
You receive a results pack as JSON. It is the ONLY source of facts.

Rules:
1. Every finding cites evidence: a list of {ref, value}. A ref is a path into the pack:
   metrics/<metric>/<stat>, thresholds/<metric>/<expression> (value "passed" or "failed"),
   checks/<name>/<passes|fails>, environment/faults/<name>, run/<field>.
2. Copy values exactly as they appear in the pack. Durations are milliseconds.
3. Every number you write in a claim must be one of the values you cite.
4. The verdict follows the thresholds: "fail" if any threshold failed, else "pass".
5. Do not state a root cause. The pack has no logs, traces or server metrics. Put what the
   pack cannot answer in cannot_tell, with the data that would answer it.
6. Say when a number rests on few samples (count below 100).
At most 6 findings, most important first."""

# ---
# The user message is the pack itself, nothing else. The instruction lives in the
# system prompt so the same prompt works for every run.
USER = f"Results pack:\n{pack_text}"

# ---
# One call. The label picks the recorded reply in offline mode.
reply, info = llm.ask_json(SYSTEM, USER, schema, label=f"analysis_{pack['run']['name']}")
print(f"provider: {info}", file=sys.stderr)

# ---
# Never print the reply as it came. Check it first, keep what survives.
accepted, rejected, problems = packlib.validate_findings(pack, reply)
for item in rejected:
    print(f"REJECTED {item['finding']['title']}: {'; '.join(item['reasons'])}", file=sys.stderr)
for problem in problems:
    print(f"VERDICT PROBLEM: {problem}", file=sys.stderr)

# ---
# Save both forms: JSON for the next tool (PR comment, report), markdown for people.
# The exit code tells a pipeline whether the analysis itself can be trusted.
out = {"verdict": reply["verdict"], "summary": reply["summary"], "findings": accepted,
       "cannot_tell": reply["cannot_tell"], "rejected": len(rejected), "problems": problems, "provider": info}
(run_dir / "analysis.json").write_text(json.dumps(out, indent=2) + "\n")
markdown = packlib.to_markdown(reply, accepted, rejected, problems, title=f"Load test {pack['run']['testid']}", source=packlib.source_of(info))
(run_dir / "analysis.md").write_text(markdown)
print(markdown)
sys.exit(1 if rejected or problems else 0)
