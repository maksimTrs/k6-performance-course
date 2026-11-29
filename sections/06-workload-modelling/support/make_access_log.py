#!/usr/bin/env python3
"""Writes a SYNTHETIC access log for the load profile lesson: one day of QuickPizza traffic.

Nothing here is real user data. The file is generated from a fixed seed, so
everybody gets the same log and the same numbers in the lesson.

It is a 1:100 sample: think of it as one request kept out of every hundred.
That is why 07_log_to_profile.py takes --scale 100.

    python3 support/make_access_log.py            # writes data/access.log
"""
import math
import os
import random
from datetime import datetime, timedelta, timezone

random.seed(20261110)
DAY = datetime(2026, 11, 10, tzinfo=timezone.utc)
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "access.log")

# Share of the day's sessions that start in each hour (0..23). Evening peak at 20:00.
HOURLY = [1.0, 0.7, 0.5, 0.4, 0.4, 0.6, 1.2, 2.2, 3.0, 3.4, 3.6, 4.2,
          5.6, 5.0, 3.8, 3.4, 3.6, 4.6, 6.4, 8.6, 9.6, 7.4, 4.4, 2.2]
SESSIONS = 6000
MIX = [("browse", 0.80), ("buy", 0.15), ("admin", 0.05)]
AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/142.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) Safari/605.1.15",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Mobile/15E148",
    "Mozilla/5.0 (Linux; Android 15) Chrome/142.0 Mobile Safari/537.36",
]


def think():
    """Seconds between two clicks: mostly short, sometimes long (log-normal)."""
    return min(30.0, max(1.0, random.lognormvariate(math.log(7.0), 0.8)))


def steps(kind):
    pizza = random.randint(1, 4000)
    rating = random.randint(1, 900)
    if kind == "browse":
        s = [("GET", "/", 200), ("GET", "/api/quotes", 200), ("GET", "/api/doughs", 200),
             ("POST", "/api/pizza", 200)]
        if random.random() < 0.5:
            s.append(("GET", f"/api/pizza/{pizza}", 200))
        if random.random() < 0.3:
            s.append(("POST", "/api/pizza", 200))
        return s
    if kind == "buy":
        return [("GET", "/", 200), ("POST", "/api/users/token/login", 200), ("POST", "/api/pizza", 200),
                ("GET", f"/api/pizza/{pizza}", 200), ("POST", "/api/ratings", 201), ("GET", "/api/ratings", 200)]
    return [("POST", "/api/admin/login?user=admin&password=REDACTED", 200), ("GET", "/api/ratings", 200),
            ("GET", f"/api/ratings/{rating}", 200), ("DELETE", f"/api/ratings/{rating}", 204)]


def line(ts, ip, method, path, status, agent, took):
    stamp = ts.strftime("%d/%b/%Y:%H:%M:%S +0000")
    size = random.randint(180, 2400)
    return (ts, f'{ip} - - [{stamp}] "{method} {path} HTTP/1.1" {status} {size} "-" "{agent}" {took:.3f}\n')


rows = []
for _ in range(SESSIONS):
    hour = random.choices(range(24), weights=HOURLY)[0]
    ts = DAY + timedelta(hours=hour, seconds=random.uniform(0, 3600))
    ip = f"10.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"
    agent = random.choice(AGENTS)
    kind = random.choices([k for k, _ in MIX], weights=[w for _, w in MIX])[0]
    for method, path, status in steps(kind):
        if ts.day != DAY.day:
            break
        took = random.lognormvariate(math.log(0.045), 0.5)
        if random.random() < 0.004:
            status = 500
        rows.append(line(ts, ip, method, path, status, agent, took))
        if path == "/":
            rows.append(line(ts + timedelta(seconds=0.2), ip, "GET", "/assets/app.js", 200, agent, 0.002))
        ts += timedelta(seconds=think())

# Noise that is NOT user traffic: a health probe every minute and a crawler.
for minute in range(24 * 60):
    rows.append(line(DAY + timedelta(minutes=minute), "10.0.0.2", "GET", "/healthz", 200, "kube-probe/1.31", 0.001))
for i in range(400):
    rows.append(line(DAY + timedelta(seconds=i * 216), "10.9.9.9", "GET", "/api/quotes", 200,
                     "ExampleBot/1.0 (+https://bot.example.test)", 0.03))

rows.sort(key=lambda r: r[0])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w") as f:
    f.writelines(text for _, text in rows)
print(f"wrote {len(rows)} lines to {os.path.normpath(OUT)}")
