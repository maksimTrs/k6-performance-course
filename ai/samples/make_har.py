#!/usr/bin/env python3
"""Record a real QuickPizza session into a HAR file, without a browser.

A HAR ("HTTP Archive") is a JSON log of requests and responses. Browsers export
one from DevTools > Network > "Save all as HAR". For the course we build it
from real calls so the file is small, repeatable and has nothing private in it.

    python3 make_har.py http://localhost:3333 quickpizza-session.har

The session is what a person does: open the page (HTML + static files),
sign up, log in, ask for a pizza, rate it. It contains the three things a
converter must handle:
  1. static noise (js/css/png) that a load test usually drops,
  2. a login token that the NEXT requests reuse (must be correlated),
  3. a pizza id that the rating reuses (must be correlated).
"""
import datetime
import json
import re
import sys
import time
import urllib.error
import urllib.request

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3333"
OUT = sys.argv[2] if len(sys.argv) > 2 else "quickpizza-session.har"
entries = []


def call(method, path, body=None, headers=None):
    headers = dict(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    headers.setdefault("User-Agent", "Mozilla/5.0 (course HAR recorder)")
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    started = datetime.datetime.now(datetime.timezone.utc)
    t0 = time.perf_counter()
    try:
        resp = urllib.request.urlopen(req, timeout=10)
    except urllib.error.HTTPError as e:
        resp = e
    raw = resp.read()
    ms = (time.perf_counter() - t0) * 1000
    mime = resp.headers.get("Content-Type", "")
    text = raw.decode("utf-8", "replace") if ("json" in mime or "text" in mime) else ""
    entry = {
        "startedDateTime": started.isoformat().replace("+00:00", "Z"),
        "time": round(ms, 2),
        "request": {
            "method": method, "url": BASE + path, "httpVersion": "HTTP/1.1",
            "headers": [{"name": k, "value": v} for k, v in headers.items()],
            "queryString": [], "cookies": [], "headersSize": -1,
            "bodySize": len(data) if data else 0,
        },
        "response": {
            "status": resp.status, "statusText": resp.reason, "httpVersion": "HTTP/1.1",
            "headers": [{"name": k, "value": v} for k, v in resp.headers.items()],
            "cookies": [], "redirectURL": "", "headersSize": -1, "bodySize": len(raw),
            # Bodies of static files are left out: they only make the file big.
            "content": {"size": len(raw), "mimeType": mime, "text": text if "json" in mime else ""},
        },
        "cache": {},
        "timings": {"send": 0, "wait": round(ms, 2), "receive": 0},
    }
    if data:
        entry["request"]["postData"] = {"mimeType": "application/json", "text": data.decode()}
    entries.append(entry)
    return resp.status, text


# 1. The page and its static files (the noise).
_, html = call("GET", "/")
assets = re.findall(r'(?:href|src)="\./([^"]+\.(?:js|css|png))"', html)
for asset in assets[:8]:
    call("GET", "/" + asset)
call("GET", "/api/config")
call("GET", "/api/quotes")

# 2. Sign up and log in. The username is unique per recording.
user = {"username": f"har_user_{int(time.time())}", "password": "recorded-pass-1"}
call("POST", "/api/users", user)
time.sleep(1.2)  # a person pauses; converters can read think time from the gaps
_, login = call("POST", "/api/users/token/login", user)
token = json.loads(login)["token"]

# 3. Ask for a pizza, look at it, rate it. Both calls reuse the token; the rating reuses the pizza id.
auth = {"Authorization": f"Token {token}"}
time.sleep(2.0)
_, pizza = call("POST", "/api/pizza", {"maxCaloriesPerSlice": 1000, "mustBeVegetarian": False,
                                       "excludedIngredients": [], "excludedTools": [],
                                       "maxNumberOfToppings": 5, "minNumberOfToppings": 2}, auth)
pizza_id = json.loads(pizza)["pizza"]["id"]
time.sleep(1.5)
call("POST", "/api/ratings", {"pizza_id": pizza_id, "stars": 5}, auth)
call("GET", "/api/ratings", None, auth)

har = {"log": {"version": "1.2",
               "creator": {"name": "k6-course make_har.py", "version": "1.0"},
               "pages": [], "entries": entries}}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(har, f, indent=1)
print(f"wrote {OUT}: {len(entries)} entries, token={token}, pizza_id={pizza_id}")
for e in entries:
    print(f"  {e['response']['status']} {e['request']['method']:5} {e['request']['url'].replace(BASE, '')[:70]}")
