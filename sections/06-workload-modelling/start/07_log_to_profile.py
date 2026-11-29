#!/usr/bin/env python3
# From production numbers to a load profile
# Input:  an access log (nginx "combined" format plus the request time).
#         The course log is synthetic: python3 support/make_access_log.py
# Output: a table on screen and data/profile.json, which k6 reads in 07_run_profile.js
#
#   python3 final/07_log_to_profile.py data/access.log --scale 100

# --- keep
# Imports and settings. Already in the start file, not typed on camera.
import argparse
import json
import os
import re
import statistics
from collections import Counter, defaultdict
from datetime import datetime

parser = argparse.ArgumentParser()
parser.add_argument("logfile")
parser.add_argument("--scale", type=float, default=1.0, help="the log is a 1:N sample, multiply rates by N")
parser.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "data", "profile.json"))
args = parser.parse_args()

LINE = re.compile(r'(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+) [^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)" (\S+)')

# ---
# Step 1: read the log and throw away what is not a user.
# Health probes, bots and static files are real lines but not real load to model.
# The common mistake is to count them, and then test for traffic you never had.


# ---
# Step 2: turn URLs into endpoints. /api/pizza/3121 and /api/pizza/77 are the
# same endpoint, so every number becomes {id} and the query string is dropped.
# shows the same problem inside k6: one URL per id.


# ---
# Step 3: find the peak hour, then the busiest minute inside it.
# We size the test for the peak, not for the daily average.
# A day has quiet nights. The average hides the evening rush.


# ---
# Step 4: the endpoint mix during the peak hour, as shares that add up to 1.


# ---
# Step 5: sessions. A session is one client (IP + browser) whose requests are
# less than 30 minutes apart. Sessions give three things a URL count cannot:
# how many USERS arrive per second, what kind of user, and their think time.


# ---
# Step 6: name each session by what it did, and count the kinds in the peak hour.
# These shares become the scenario mix of the scenario mix lesson.


# ---
# Step 7: think time as percentiles, not as one average.
# draws random pauses from exactly this table.


# --- keep
# Helper code. Already in the start file, not typed on camera.
profile = {
    "source": os.path.basename(args.logfile),
    "scale": args.scale,
    "requests_in_log": len(requests),
    "average_rps": round(avg_rps, 2),
    "peak_hour": peak_hour,
    "peak_hour_rps": round(peak_hour_rps, 2),
    "peak_minute_rps": round(peak_minute_rps, 2),
    "peak_to_average": round(peak_hour_rps / avg_rps, 2),
    "sessions_per_second_at_peak": round(sessions_per_second, 2),
    "requests_per_session": round(len(requests) / len(sessions), 2),
    "scenario_mix": scenario_mix,
    "endpoint_mix": endpoint_mix,
    "think_time_seconds": think,
    "hourly_shape": [round(per_hour.get(h, 0) / peak_hour_count, 3) for h in range(24)],
}
with open(args.out, "w") as f:
    json.dump(profile, f, indent=2)

print(f"user requests in log       {len(requests)}   (scale x{args.scale:g})")
print(f"average rate               {avg_rps:8.2f} req/s")
print(f"peak hour                  {peak_hour:02d}:00   {peak_hour_rps:8.2f} req/s")
print(f"busiest minute in peak     {peak_minute_rps:8.2f} req/s")
print(f"peak / average             {peak_hour_rps / avg_rps:8.2f} x")
print(f"sessions per second (peak) {sessions_per_second:8.2f}")
print(f"requests per session       {len(requests) / len(sessions):8.2f}")
print(f"scenario mix               {scenario_mix}")
print(f"think time, seconds        {think}")
print("endpoint mix at peak:")
for name, share in endpoint_mix.items():
    print(f"  {share * 100:5.1f} %  {name}")
print(f"wrote {os.path.normpath(args.out)}")
