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
requests = []
for raw in open(args.logfile):
    m = LINE.match(raw)
    if not m:
        continue
    ip, stamp, method, path, status, agent, _took = m.groups()
    if path == "/healthz" or path.startswith("/assets/") or "bot" in agent.lower() or "probe" in agent.lower():
        continue
    when = datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z")
    requests.append((when, ip, agent, method, path))

# ---
# Step 2: turn URLs into endpoints. /api/pizza/3121 and /api/pizza/77 are the
# same endpoint, so every number becomes {id} and the query string is dropped.
# shows the same problem inside k6: one URL per id.
def endpoint(method, path):
    path = path.split("?")[0]
    return method + " " + re.sub(r"/\d+", "/{id}", path)

# ---
# Step 3: find the peak hour, then the busiest minute inside it.
# We size the test for the peak, not for the daily average.
# A day has quiet nights. The average hides the evening rush.
per_hour = Counter(r[0].hour for r in requests)
peak_hour, peak_hour_count = per_hour.most_common(1)[0]
per_minute = Counter(r[0].minute for r in requests if r[0].hour == peak_hour)
avg_rps = len(requests) / 86400 * args.scale
peak_hour_rps = peak_hour_count / 3600 * args.scale
peak_minute_rps = max(per_minute.values()) / 60 * args.scale

# ---
# Step 4: the endpoint mix during the peak hour, as shares that add up to 1.
mix = Counter(endpoint(r[3], r[4]) for r in requests if r[0].hour == peak_hour)
endpoint_mix = {name: round(count / peak_hour_count, 4) for name, count in mix.most_common()}

# ---
# Step 5: sessions. A session is one client (IP + browser) whose requests are
# less than 30 minutes apart. Sessions give three things a URL count cannot:
# how many USERS arrive per second, what kind of user, and their think time.
by_client = defaultdict(list)
for when, ip, agent, method, path in requests:
    by_client[(ip, agent)].append((when, endpoint(method, path)))

sessions, thinks = [], []
for hits in by_client.values():
    current = [hits[0]]
    for prev, hit in zip(hits, hits[1:]):
        gap = (hit[0] - prev[0]).total_seconds()
        if gap > 1800:
            sessions.append(current)
            current = []
        elif gap >= 1:
            thinks.append(gap)
        current.append(hit)
    sessions.append(current)

# ---
# Step 6: name each session by what it did, and count the kinds in the peak hour.
# These shares become the scenario mix of the scenario mix lesson.
def kind(session):
    names = {name for _, name in session}
    if "POST /api/admin/login" in names:
        return "admin"
    return "buy" if "POST /api/ratings" in names else "browse"

peak_sessions = [s for s in sessions if s[0][0].hour == peak_hour]
kinds = Counter(kind(s) for s in peak_sessions)
scenario_mix = {k: round(v / len(peak_sessions), 3) for k, v in kinds.most_common()}
sessions_per_second = len(peak_sessions) / 3600 * args.scale

# ---
# Step 7: think time as percentiles, not as one average.
# draws random pauses from exactly this table.
cuts = statistics.quantiles(thinks, n=100)
think = {f"p{p}": round(cuts[p - 1], 1) for p in (10, 25, 50, 75, 90, 99)}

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
