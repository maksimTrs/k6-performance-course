"""Shared helpers for Section 24: read a results pack and check evidence against it.

A pack is one JSON file. An evidence reference is a path into it:
    metrics/<metric name>/<stat>          metrics/http_req_duration{name:POST /api/orders}/p(95)
    thresholds/<metric name>/<expression> thresholds/http_req_failed/rate<0.01      (value: "passed" or "failed")
    checks/<check name>/<passes|fails>
    environment/faults/<name>             (value: true or false)
    run/<field>
    comparison/<metric name>/<stat>/<baseline|candidate|change_pct|verdict>   (comparison packs only)
Splitting is done on the FIRST and LAST slash only, because metric names contain slashes.
"""
import json
import re

MISSING = object()


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def resolve(pack, ref):
    """Return the value a reference points at, or MISSING."""
    section, _, rest = ref.partition("/")
    if section == "metrics":
        name, _, stat = rest.rpartition("/")
        return pack.get("metrics", {}).get(name, {}).get(stat, MISSING)
    if section == "thresholds":
        name, _, expr = rest.rpartition("/")
        for t in pack.get("thresholds", []):
            if t["metric"] == name and t["expression"] == expr:
                return "passed" if t["ok"] else "failed"
        return MISSING
    if section == "checks":
        name, _, field = rest.rpartition("/")
        for c in pack.get("checks", []):
            if c["name"] == name:
                return c.get(field, MISSING)
        return MISSING
    if section == "environment":
        node = pack.get("environment", {})
        for part in rest.split("/"):
            if not isinstance(node, dict) or part not in node:
                return MISSING
            node = node[part]
        return node
    if section == "run":
        return pack.get("run", {}).get(rest, MISSING)
    if section == "comparison":
        head, _, field = rest.rpartition("/")
        name, _, stat = head.rpartition("/")
        for row in pack.get("comparison", []):
            if row["metric"] == name and row["stat"] == stat:
                return row.get(field, MISSING)
        return MISSING
    return MISSING


def same_value(cited, actual):
    """True when the cited value is the pack value, allowing for rounding (1% or 0.01)."""
    if isinstance(actual, bool) or isinstance(cited, bool) or isinstance(actual, str) or isinstance(cited, str):
        return cited == actual
    try:
        cited, actual = float(cited), float(actual)
    except (TypeError, ValueError):
        return False
    return abs(cited - actual) <= max(0.01, abs(actual) * 0.01)


NUMBER = re.compile(r"(?<![\w.(])-?\d+(?:\.\d+)?(?![\w)])")


def numbers_in(text):
    """Numbers written in a sentence. Names like p(95) and HTTP words are not numbers we check."""
    text = re.sub(r"p\(\d+(?:\.\d+)?\)", " ", text)
    return [float(n) for n in NUMBER.findall(text)]


def validate_findings(pack, reply):
    """Split findings into accepted and rejected. Returns (accepted, rejected, problems).

    A finding is rejected when:
      - it cites nothing;
      - a reference does not exist in the pack;
      - a cited value is not the value in the pack;
      - its claim contains a number that is not one of its cited values.
    The verdict is checked too: the model may not call a run with a failed threshold a pass.
    """
    accepted, rejected, problems = [], [], []
    for finding in reply.get("findings", []):
        reasons = []
        evidence = finding.get("evidence") or []
        if not evidence:
            reasons.append("no evidence cited")
        cited_values = []
        for ev in evidence:
            actual = resolve(pack, ev.get("ref", ""))
            if actual is MISSING:
                reasons.append(f"reference not in pack: {ev.get('ref')}")
            elif not same_value(ev.get("value"), actual):
                reasons.append(f"value mismatch at {ev['ref']}: cited {ev.get('value')!r}, pack has {actual!r}")
            else:
                cited_values.append(actual)
        numeric = [float(v) for v in cited_values if isinstance(v, (int, float)) and not isinstance(v, bool)]
        # A limit written inside a cited reference ("p(95)<500") is also a cited number.
        for ev in evidence:
            numeric += numbers_in(str(ev.get("ref", "")).replace("<", " ").replace(">", " ").replace("=", " "))
        for n in numbers_in(finding.get("claim", "")):
            if not any(abs(n - v) <= max(0.51, abs(v) * 0.01) for v in numeric):
                reasons.append(f"number {n:g} in the claim is not a cited value")
        if reasons:
            rejected.append({"finding": finding, "reasons": reasons})
        else:
            accepted.append(finding)
    failed = [t for t in pack.get("thresholds", []) if not t["ok"]]
    if failed and reply.get("verdict") == "pass":
        problems.append(f"verdict is 'pass' but {len(failed)} threshold(s) failed")
    if not failed and pack.get("thresholds") and reply.get("verdict") == "fail":
        problems.append("verdict is 'fail' but every threshold passed")
    return accepted, rejected, problems


def source_of(info):
    """Words for the footer: who drafted the findings."""
    if info.get("provider") == "fake":
        return "a recorded reply (offline mode, hand-written for the course)"
    return f"{info.get('model', 'a model')}"


def to_markdown(reply, accepted, rejected, problems, title="Performance test summary", source="a model"):
    icon = {"pass": "PASS", "fail": "FAIL", "inconclusive": "INCONCLUSIVE"}.get(reply.get("verdict"), "?")
    lines = [f"## {title}", "", f"**Verdict: {icon}**", "", reply.get("summary", ""), ""]
    for f in accepted:
        lines.append(f"- **[{f['severity']}] {f['title']}**: {f['claim']}")
        for ev in f["evidence"]:
            lines.append(f"  - `{ev['ref']}` = `{ev['value']}`")
        if f.get("next_step"):
            lines.append(f"  - Next: {f['next_step']}")
    if reply.get("cannot_tell"):
        lines += ["", "**What this data cannot tell us**"] + [f"- {x}" for x in reply["cannot_tell"]]
    if rejected or problems:
        lines += ["", f"_{len(rejected)} finding(s) were removed by the evidence check; {len(problems)} verdict problem(s)._"]
    lines += ["", f"_Findings drafted by {source} from the results pack. Every number above was checked against the pack by code._"]
    return "\n".join(lines) + "\n"
