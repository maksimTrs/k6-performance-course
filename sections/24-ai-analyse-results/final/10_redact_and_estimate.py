#!/usr/bin/env python3
# Limits: privacy and cost, measured before anything is sent.
# Redacts what must not leave the building and estimates what the call would cost.
#   python3 sections/24-ai-analyse-results/final/10_redact_and_estimate.py ai/analysis/runs/candidate/pack.json
#   python3 sections/24-ai-analyse-results/final/10_redact_and_estimate.py ai/samples/quickpizza-session.har
import json
import pathlib
import re
import sys

# --- keep
# Any text file can be checked: a results pack, a HAR, a log excerpt.
path = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "ai/analysis/runs/candidate/pack.json")
text = path.read_text(encoding="utf-8", errors="replace")

# ---
# What we look for. Each rule is a name, a pattern and a replacement.
# The list is short on purpose: these are the things that really turn up in
# performance data. Tokens in headers, emails in test data, internal host names.
RULES = [
    ("bearer or token header", re.compile(r"((?:Bearer|Token)\s+)[A-Za-z0-9._\-]{8,}"), r"\1<REDACTED>"),
    ("JWT", re.compile(r"eyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}"), "<REDACTED_JWT>"),
    ("password field", re.compile(r'(\\?"password\\?"\s*:\s*\\?")[^"\\]+'), r"\1<REDACTED>"),
    ("email address", re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}"), "<EMAIL>"),
    ("cookie value", re.compile(r"((?:csrf_token|session|sid)=)[A-Za-z0-9]{8,}"), r"\1<REDACTED>"),
    ("private IP address", re.compile(r"\b(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(?:\.\d{1,3})?\b"), "<PRIVATE_IP>"),
]

# ---
# Apply every rule and count the hits. The count is the lesson: a results pack
# should have zero, a HAR almost never does.
redacted, hits = text, {}
for name, pattern, replacement in RULES:
    redacted, count = pattern.subn(replacement, redacted)
    if count:
        hits[name] = count
print(f"{path}: {len(text)} characters")
for name, count in hits.items():
    print(f"  redacted {count:3} x {name}")
if not hits:
    print("  nothing to redact")

# ---
# Cost, estimated offline. Roughly 4 characters per token for English and JSON is good
# enough for a budget. With an API key, client.messages.count_tokens gives the exact
# number for free. Prices are per million tokens and change: read them from a config.
PRICE_IN, PRICE_OUT = 4.00, 20.00   # claude-opus-5-5, USD per million tokens (November 2026)
tokens_in = len(redacted) // 4 + 600          # + the system prompt
tokens_out = 1500                             # a findings JSON of six items
cost = tokens_in / 1e6 * PRICE_IN + tokens_out / 1e6 * PRICE_OUT
print(f"estimate: {tokens_in} input tokens + {tokens_out} output tokens = ${cost:.4f} per analysis")
print(f"          one analysis per pull request, 200 pull requests a month: ${cost * 200:.2f}")

# ---
# The same arithmetic shows why we built a pack. Sending the raw k6 JSON stream
# (--out json, one line per sample) for a 10 minute test is hundreds of megabytes:
# it does not fit in any context window, and most of it is noise for this question.
if path.name == "pack.json":
    raw = path.with_name("summary.json")
    if raw.exists():
        print(f"raw summary would be {raw.stat().st_size // 4} tokens; the pack is {len(text) // 4}")

# --- keep
# Write the redacted copy next to the original. Send this one, never the original.
out = path.with_name(path.stem + ".redacted" + path.suffix)
out.write_text(redacted, encoding="utf-8")
print(f"wrote {out}")
sys.exit(0)
