#!/usr/bin/env python3
# Headroom and peak planning
# Run:  python3 02_headroom_plan.py
#       python3 02_headroom_plan.py --capacity 2000 --peak 5200 --growth 0.3 --headroom 0.4
# Input is the capacity number from the breakpoint lesson (requests/second ONE instance serves
# inside the SLO). Output is how many instances to run, and why.

# --- keep
# Setup that is not typed on camera.
import argparse
import math

p = argparse.ArgumentParser()
p.add_argument("--capacity", type=float, default=2000, help="requests/s one instance serves inside the SLO (measured)")
p.add_argument("--peak", type=float, default=5200, help="highest requests/s seen in production (from monitoring)")
p.add_argument("--growth", type=float, default=0.30, help="expected growth until the next review, 0.30 = 30 percent")
p.add_argument("--headroom", type=float, default=0.40, help="share of capacity kept free at peak")
p.add_argument("--scaling", type=float, default=1.0, help="scale-out efficiency from the scale-out lesson (1.0 = perfect)")
a = p.parse_args()

# ---
# Step 1: the load we plan for is not today's average and not today's peak.
# It is the peak we expect at the END of the planning period.
planned_peak = a.peak * (1 + a.growth)

# ---
# Step 2: headroom. We never plan to run at 100 percent of the measured
# capacity: the test mix is not exactly production, deployments take
# instances away, and response time climbs steeply near the limit.
# 40 percent headroom means: at peak, each instance works at 60 percent.
usable_per_instance = a.capacity * (1 - a.headroom)

# ---
# Step 3: scaling is rarely perfect. If two instances gave 1.8 times the
# throughput of one, the efficiency is 0.9 and every extra instance adds
# only 90 percent. Use the number you measured, not 1.0, if you have it.
usable_per_instance *= a.scaling
needed = math.ceil(planned_peak / usable_per_instance)

# ---
# Step 4: one more, so that losing one instance (a crash, a deployment, a
# zone outage) does not push the others over their limit. This is "N+1".
with_spare = needed + 1
load_if_one_fails = planned_peak / (needed * a.capacity * a.scaling)

# ---
# Print the reasoning, not just the answer. A capacity plan that is one
# number gets argued about; a plan that shows its steps gets approved.
print(f"measured capacity per instance : {a.capacity:8.0f} req/s (inside the SLO)")
print(f"peak today                     : {a.peak:8.0f} req/s")
print(f"planned peak (+{a.growth:.0%} growth)     : {planned_peak:8.0f} req/s")
print(f"usable per instance            : {usable_per_instance:8.0f} req/s ({a.headroom:.0%} headroom, {a.scaling:.2f} scaling)")
print(f"instances for the peak         : {needed:8d}")
print(f"instances with one spare (N+1) : {with_spare:8d}")
print(f"if one of the {with_spare} fails, the rest run at {load_if_one_fails:.0%} of measured capacity")
print(f"on a normal day ({a.peak:.0f} req/s) each of the {with_spare} runs at {a.peak / (with_spare * a.capacity * a.scaling):.0%}")
