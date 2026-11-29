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


# ---
# Apply every rule and count the hits. The count is the lesson: a results pack
# should have zero, a HAR almost never does.


# ---
# Cost, estimated offline. Roughly 4 characters per token for English and JSON is good
# enough for a budget. With an API key, client.messages.count_tokens gives the exact
# number for free. Prices are per million tokens and change: read them from a config.


# ---
# The same arithmetic shows why we built a pack. Sending the raw k6 JSON stream
# (--out json, one line per sample) for a 10 minute test is hundreds of megabytes:
# it does not fit in any context window, and most of it is noise for this question.


# --- keep
# Write the redacted copy next to the original. Send this one, never the original.
out = path.with_name(path.stem + ".redacted" + path.suffix)
out.write_text(redacted, encoding="utf-8")
print(f"wrote {out}")
sys.exit(0)
