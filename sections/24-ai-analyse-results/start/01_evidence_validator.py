#!/usr/bin/env python3
# The rule: every claim cites a metric, a log line or a trace.
# Code enforces the rule. A model's finding is kept only if what it cites is really in the data.
#   python3 sections/24-ai-analyse-results/final/01_evidence_validator.py
import json
import pathlib
import sys

# --- keep
# packlib.validate_findings is the checker (ai/analysis/packlib.py, 60 lines, read it once).
# Two recorded replies about the SAME run: a careful one and a careless one.
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "ai" / "analysis"))
import packlib  # noqa: E402

pack = packlib.load(ROOT / "ai/analysis/runs/candidate/pack.json")
REPLIES = ["analysis_candidate", "analysis_hallucinated"]

# ---
# A language model writes fluent text whether or not it is true. In performance work
# the dangerous sentence is a confident cause: "the connection pool is exhausted".
# So we do not ask the model to be careful. We give it a format where every claim
# carries references, and we check the references with code.


    # ---
    # A reference is a path into the pack, for example
    #   metrics/http_req_duration{name:POST /api/orders}/p(95)
    # and it comes with the value the model says it saw there.


    # ---
    # Four ways to be rejected: no evidence at all, a reference that does not exist,
    # a value that is not the value in the pack, or a number in the sentence that
    # was never cited. Rounding is allowed: 1 percent.


    # ---
    # The verdict is not the model's to decide either. Thresholds decide pass or fail.
    # If the model says "pass" and a threshold failed, that is a problem we report.


# ---
# What the check does NOT prove: that the finding is the right interpretation.
# "p95 is 2961 ms" can be verified. "because the supplier is slow" needs a trace,
# and that comes later in this section. Verified numbers, then verified causes.
