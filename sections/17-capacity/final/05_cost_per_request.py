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
requests_per_hour_full = a.capacity * 3600
floor = a.price / requests_per_hour_full * 1_000_000

# ---
# The real case: traffic has nights and weekends, and we keep headroom.
# Average utilisation is the number that decides the bill. At 25 percent
# use, each request costs four times the floor.
requests_per_hour_real = requests_per_hour_full * a.avg_util
real = a.price / requests_per_hour_real * 1_000_000

# ---
# The monthly view, for the whole fleet.
monthly_cost = a.price * HOURS_PER_MONTH * a.instances
monthly_requests = requests_per_hour_real * HOURS_PER_MONTH * a.instances

# ---
# What a performance fix is worth. If a fix doubles capacity per instance,
# the same traffic needs half the instances (never fewer than 2: you still
# want a spare). This line is how the bottleneck lab pays for itself.
instances_after = max(2, -(-a.instances // a.speedup))
saving = (a.instances - instances_after) * a.price * HOURS_PER_MONTH

# ---
# Say clearly what is NOT in the number: database, network, storage, people.
# Cost per request from compute alone is a lower bound.
print(f"price per instance-hour        : {a.price:.4f}")
print(f"cost per million requests, instance 100% busy : {floor:.4f}")
print(f"cost per million requests, at {a.avg_util:.0%} average use : {real:.4f}")
print(f"fleet of {a.instances}: {monthly_cost:,.2f} per month for {monthly_requests / 1e6:,.0f} million requests")
print(f"a {a.speedup:.1f}x capacity fix: {a.instances} -> {int(instances_after)} instances, saves {saving:,.2f} per month")
print("not included: database, cache, network, storage, load balancer, engineering time")
