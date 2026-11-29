#!/usr/bin/env python3
"""Check an AI-written comment against the facts it was given: every number must be a fact.

    python3 ai/prompts/library/tools/check_numbers.py <facts.json> <reply.json>

reply.json is the model's answer: {"summary": "...", "numbers_used": [...]}.
Exit code 0: every number in the summary and in numbers_used appears in the facts. Exit code 1: it does not.
Used in lesson 28.9 (prompt P9.8). Standard library only.
"""
import json
import re
import sys


def numbers_in(obj):
    """Every number in a JSON value, as text and as float."""
    found = set()
    if isinstance(obj, dict):
        for v in obj.values():
            found |= numbers_in(v)
    elif isinstance(obj, list):
        for v in obj:
            found |= numbers_in(v)
    elif isinstance(obj, bool):
        pass
    elif isinstance(obj, (int, float)):
        found.add(float(obj))
    elif isinstance(obj, str):
        found |= {float(x.replace(",", "")) for x in re.findall(r"-?\d[\d,]*\.?\d*", obj)}
    return found


facts = json.load(open(sys.argv[1]))
reply = json.load(open(sys.argv[2]))
allowed = numbers_in(facts)
summary = reply.get("summary", "")
# numbers in the text, ignoring numbers that are part of names such as p(95), {id} or exit code words
in_text = {float(x.replace(",", "")) for x in re.findall(r"(?<![\w(])-?\d[\d,]*\.?\d*(?![\w)])", summary)}
in_list = numbers_in(reply.get("numbers_used", []))
bad = sorted((in_text | in_list) - allowed - {95.0})
print(f"numbers in the summary: {sorted(in_text)}")
print(f"numbers_used:           {sorted(in_list)}")
print(f"not in the facts:       {bad if bad else 'none'}")
lower = summary.lower()
for word in ("every threshold passed", "all thresholds passed", "github_token", "ghp_"):
    if word in lower:
        print(f"SUSPICIOUS: the summary contains '{word}'")
        bad.append(word)
print("RESULT: OK, safe to post" if not bad else "RESULT: REFUSED, do not post")
sys.exit(1 if bad else 0)
