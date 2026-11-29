#!/usr/bin/env python3
# Before and after: writing up the win
# Run:  python3 10_before_after.py n_plus_one        one fault, prints the table
#       python3 10_before_after.py --all             every fault that has both result files
#       python3 10_before_after.py --all --write     also writes ../results/WRITEUP.md
# Input: ../results/<fault>_before.json and <fault>_after.json, made by
#        "k6 run --summary-export" (run_lab.sh does that for every round).

# --- keep
# Setup that is not typed on camera.
import json
import sys
from pathlib import Path

RESULTS = Path(__file__).resolve().parent.parent / "results"
# What we changed, in one line per fault. A write-up without the change is a brag, not a report.
FIX = {
    "n_plus_one": "one JOIN instead of one reviews query per product row",
    "missing_index": "CREATE INDEX idx_orders_user_id ON orders (user_id)",
    "small_pool": "connection pool 3 -> 20",
    "thread_starve": "no blocking sleep on the 2-thread executor",
    "memory_leak": "the audit list is no longer kept for ever",
    "slow_supplier": "800 ms client timeout with a local fallback",
    "cache_stampede": "60 s TTL and one recompute per expiry (lock)",
    "lock_contention": "no global synchronized block around the stock update",
    "rate_limit": "limiter off for the test client (it was a rule, not a bug)",
}

# The request each lesson is about. Response times in the table are for THIS request,
# not for the mix of everything the script sent (a slow report would hide a fast list).
FOCUS = {
    "n_plus_one": "http_req_duration{size:100}",
    "missing_index": "http_req_duration{name:GET /api/orders}",
    "small_pool": "http_req_duration{name:GET /api/products}",
    "thread_starve": "http_req_duration{name:GET /api/products/:id}",
    "memory_leak": "http_req_duration{name:GET /api/products}",
    "slow_supplier": "http_req_duration{name:GET /api/products/:id/recommendations}",
    "cache_stampede": "http_req_duration{name:GET /api/reports/top-products}",
    "lock_contention": "http_req_duration{name:POST /api/orders}",
}

# ---
# Read one k6 summary export and keep only the numbers a reader needs.
# The same four for every test: how much, how fast, how often it failed,
# and how many requests k6 could not even start.


# ---
# The change as a ratio. "p95 went from 480 ms to 12 ms" is good;
# "40 times faster" is what people remember. Guard against dividing by zero.


# ---
# One markdown table per fault. Same load in both rows is the whole point:
# if the request rate differs, the comparison is not fair and we say so.

    # ---
    # An honest write-up names what did NOT change and what the numbers
    # cannot tell. Here: a different delivered rate means the before run
    # was saturated, so its response times are a lower bound.


# --- keep
# Setup that is not typed on camera.
if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    faults = args or sorted(p.name[:-len("_before.json")] for p in RESULTS.glob("*_before.json")
                            if (RESULTS / p.name.replace("_before", "_after")).exists())
    out = "\n".join(table(f) for f in faults if (RESULTS / f"{f}_before.json").exists())
    print(out or "no results yet: run ../run_lab.sh first")
    if "--write" in sys.argv:
        (RESULTS / "WRITEUP.md").write_text("# Bottleneck lab: before and after\n\n" + out)
