#!/usr/bin/env python3
# Cost per request
# Run:  python3 05_cost_per_request.py
#       python3 05_cost_per_request.py --price 0.0832 --capacity 2000 --avg-util 0.25
# The prices are EXAMPLES you replace with your own bill. The method is the lesson:
# a performance fix is worth money, and this is how you say how much.

# --- keep
# Setup that is not typed on camera.
import argparse

p = argparse.ArgumentParser()
p.add_argument("--price", type=float, default=0.10, help="price of ONE instance per hour, in your currency (example value)")
p.add_argument("--capacity", type=float, default=2000, help="requests/s one instance serves inside the SLO (the breakpoint lesson)")
p.add_argument("--avg-util", type=float, default=0.25, help="average use of that capacity over a month (0.25 = 25 percent)")
p.add_argument("--instances", type=int, default=6, help="instances you run (the headroom lesson)")
p.add_argument("--speedup", type=float, default=2.0, help="a fix that multiplies capacity per instance by this")
a = p.parse_args()
HOURS_PER_MONTH = 730

# ---
# The best case: an instance that is busy all the time, exactly at its
# capacity. Nobody runs like that, but it is the floor: you can never pay
# less per request than this on this instance type.


# ---
# The real case: traffic has nights and weekends, and we keep headroom.
# Average utilisation is the number that decides the bill. At 25 percent
# use, each request costs four times the floor.


# ---
# The monthly view, for the whole fleet.


# ---
# What a performance fix is worth. If a fix doubles capacity per instance,
# the same traffic needs half the instances (never fewer than 2: you still
# want a spare). This line is how the bottleneck lab pays for itself.


# ---
# Say clearly what is NOT in the number: database, network, storage, people.
# Cost per request from compute alone is a lower bound.
