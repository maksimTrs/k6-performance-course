#!/usr/bin/env python3
"""Cloud vs self-hosted: cost and when each fits.

Grafana Cloud k6 usage is counted in VU hours (VUh):

    VUh = maximum number of VUs * test duration in minutes / 60
    (duration rounded up to the next minute, at least 1 VUh per test run)

This script turns a test plan into VU hours per month, so you can hold it
against your plan's included amount. It contains NO prices: prices, the free
allowance and the multipliers for browser VUs change, so read them from
https://grafana.com/pricing/ on the day you decide and pass them in.

    python3 07_vuh_estimate.py
    python3 07_vuh_estimate.py --included-vuh 500 --price-per-vuh 0.15
"""
# Checked 2026-11-18 against https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/performance-testing/ :
# minutes rounded up, minimum 1 VUh per test (2 with browser VUs), browser VUs x10, local streaming 25 % adjustment.
# VERIFY again before deciding: the billing model (per-minute VUh, multipliers for browser VUs, local-execution adjustment)
# depends on the subscription; the formula here is the baseline from the Grafana billing docs.
# --- keep
# Standard library imports and the command line. Already there, not typed.
import argparse
import math

parser = argparse.ArgumentParser()
parser.add_argument("--included-vuh", type=float, default=None, help="VUh included in your plan per month")
parser.add_argument("--price-per-vuh", type=float, default=None, help="price of one extra VUh, from the pricing page")
args = parser.parse_args()

# ---
# The test plan of this course, per month: name, max VUs, minutes, runs per month.
# This is the "what runs where" policy from the pipeline principles section with numbers on it.
# Change the rows to your own plan.
PLAN = [
    ("smoke on pull requests", 2, 1, 200),
    ("nightly load test", 20, 13, 30),
    ("weekly soak test", 15, 247, 4),
    ("stress test before a release", 120, 7, 2),
]

# ---
# The formula, once. The MAXIMUM number of VUs counts, not the average:
# a test that ramps to 120 VUs for one minute is billed as 120 VUs for its
# whole duration. Short spikes to a high VU count are the expensive shape.
# And every run costs at least MIN_VUH: many tiny runs add up fast.
MIN_VUH = 1


def vuh(max_vus, minutes):
    return max(MIN_VUH, max_vus * math.ceil(minutes) / 60)


# ---
# Add it up and show which test eats the budget.
# It is rarely the big stress test. It is the thing that runs most often or longest.
total = 0.0
print(f"{'test':<32}{'VUs':>5}{'min':>6}{'runs':>6}{'VUh/month':>11}")
for name, max_vus, minutes, runs in PLAN:
    monthly = vuh(max_vus, minutes) * runs
    total += monthly
    print(f"{name:<32}{max_vus:>5}{minutes:>6}{runs:>6}{monthly:>11.1f}")
print(f"{'total':<32}{'':>17}{total:>11.1f}")

# ---
# Compare with the plan, only if the numbers were given.
# Self-hosting has no VUh bill, but it is not free: you pay for the load
# generator machines, for storing the metrics, and for the time to run both.
if args.included_vuh is not None:
    extra = max(0.0, total - args.included_vuh)
    print(f"\nincluded: {args.included_vuh:.0f} VUh, over the allowance: {extra:.1f} VUh")
    if args.price_per_vuh is not None:
        print(f"extra cost at {args.price_per_vuh} per VUh: {extra * args.price_per_vuh:.2f} per month")
