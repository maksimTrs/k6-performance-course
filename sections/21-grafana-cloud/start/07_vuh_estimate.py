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


# ---
# The formula, once. The MAXIMUM number of VUs counts, not the average:
# a test that ramps to 120 VUs for one minute is billed as 120 VUs for its
# whole duration. Short spikes to a high VU count are the expensive shape.
# And every run costs at least MIN_VUH: many tiny runs add up fast.


# ---
# Add it up and show which test eats the budget.
# It is rarely the big stress test. It is the thing that runs most often or longest.


# ---
# Compare with the plan, only if the numbers were given.
# Self-hosting has no VUh bill, but it is not free: you pay for the load
# generator machines, for storing the metrics, and for the time to run both.
