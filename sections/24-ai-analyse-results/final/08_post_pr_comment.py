#!/usr/bin/env python3
# An AI comment on every pull request (the script the workflow calls).
# Builds the comment from files the earlier steps produced, then posts it or prints it.
#   python3 sections/24-ai-analyse-results/final/08_post_pr_comment.py ai/analysis/runs/candidate --dry-run
import json
import os
import pathlib
import sys
import urllib.request

# --- keep
# Inputs: a run folder holding analysis.json (the first analysis) and, if a baseline was
# available, comparison.json (the run comparison). No model is called in this script.
run_dir = pathlib.Path(next((a for a in sys.argv[1:] if not a.startswith("--")), "ai/analysis/runs/candidate"))
dry_run = "--dry-run" in sys.argv or not os.environ.get("GITHUB_TOKEN")
analysis = json.loads((run_dir / "analysis.json").read_text())
pack = json.loads((run_dir / "pack.json").read_text())
comparison_file = run_dir / "comparison.json"

# ---
# The marker is an HTML comment, invisible on GitHub. It lets the next run find
# ITS OWN comment and update it, instead of adding a new comment on every push.
MARKER = "<!-- k6-ai-summary -->"

# ---
# The top of the comment is facts from code, not from the model: verdict from the
# thresholds, and the list of failed thresholds. If the AI step broke, this still posts.
failed = [t for t in pack["thresholds"] if not t["ok"]]
lines = [MARKER, f"### Load test `{pack['run']['testid']}`: {'FAILED' if failed else 'passed'}", ""]
lines.append(f"{len(pack['thresholds']) - len(failed)} of {len(pack['thresholds'])} thresholds passed. "
             f"Commit `{pack['run']['git_sha']}`, k6 {pack['run']['k6_version']}.")
for t in failed:
    lines.append(f"- :x: `{t['metric']}` `{t['expression']}`")

# ---
# Then the regression table from the deterministic comparison: only rows that changed.
if comparison_file.exists():
    rows = [r for r in json.loads(comparison_file.read_text())["comparison"] if r["verdict"] in ("regression", "improvement")]
    if rows:
        lines += ["", "| Metric | Stat | Baseline | This run | Change | |", "|---|---|---|---|---|---|"]
        lines += [f"| `{r['metric']}` | {r['stat']} | {r['baseline']} | {r['candidate']} | {r['change_pct']}% | {r['verdict']} |" for r in rows]

# ---
# Only now the model's part, clearly labelled, folded away by default, and only the
# findings that passed the evidence check. A reviewer can open the references.
lines += ["", "<details><summary>AI summary (checked against the data, may still be wrong about causes)</summary>", "",
          analysis["summary"], ""]
for f in analysis["findings"]:
    refs = ", ".join(f"`{e['ref']}`={e['value']}" for e in f["evidence"])
    lines.append(f"- **{f['title']}** ({f['severity']}): {f['claim']} _Evidence: {refs}_")
if analysis.get("rejected"):
    lines.append(f"\n_{analysis['rejected']} finding(s) were dropped because their evidence did not match the data._")
lines += ["", "</details>"]
body = "\n".join(lines)

# ---
# Posting. A dry run prints the comment: that is what runs locally and in forks,
# where the token cannot write. In a pull_request event GITHUB_REF is refs/pull/<n>/merge.
if dry_run:
    print(body)
    sys.exit(0)


def github(method, url, payload=None):
    request = urllib.request.Request(url, method=method, data=json.dumps(payload).encode() if payload else None, headers={
        "Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}", "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read() or b"null")


# --- keep
# Find our earlier comment by the marker; update it, or create the first one.
repo, pr = os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_REF"].split("/")[2]
api = f"{os.environ.get('GITHUB_API_URL', 'https://api.github.com')}/repos/{repo}"
mine = [c for c in github("GET", f"{api}/issues/{pr}/comments?per_page=100") if MARKER in c["body"]]
if mine:
    github("PATCH", f"{api}/issues/comments/{mine[0]['id']}", {"body": body})
else:
    github("POST", f"{api}/issues/{pr}/comments", {"body": body})
print(f"comment {'updated' if mine else 'created'} on PR #{pr}")
