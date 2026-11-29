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


# ---
# Step 2: headroom. We never plan to run at 100 percent of the measured
# capacity: the test mix is not exactly production, deployments take
# instances away, and response time climbs steeply near the limit.
# 40 percent headroom means: at peak, each instance works at 60 percent.


# ---
# Step 3: scaling is rarely perfect. If two instances gave 1.8 times the
# throughput of one, the efficiency is 0.9 and every extra instance adds
# only 90 percent. Use the number you measured, not 1.0, if you have it.


# ---
# Step 4: one more, so that losing one instance (a crash, a deployment, a
# zone outage) does not push the others over their limit. This is "N+1".


# ---
# Print the reasoning, not just the answer. A capacity plan that is one
# number gets argued about; a plan that shows its steps gets approved.
