#!/usr/bin/env bash
# The built-in web dashboard and HTML report export
# Run:  bash 02_web_dashboard.sh
# The dashboard is part of k6. No extension, no Grafana, no database.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../samples
SCRIPT=01_reading_results.js

# ---
# Step 1: switch the dashboard on with one environment variable.
# k6 serves it on http://localhost:5665 while the test runs.
# K6_WEB_DASHBOARD_OPEN=true would also open your browser; we leave it off on a server.
# The dashboard dies when the test ends. That is why step 2 exists.
K6_WEB_DASHBOARD=true \
  k6 run --quiet -e DURATION=10s "$SCRIPT" >/dev/null &
K6_PID=$!

# ---
# Prove it is alive: ask the dashboard port for its page while the test is running.
# Common mistake: looking for it after the run finished. The port is closed by then.
sleep 5
curl -sL -o /dev/null -w "dashboard answered with HTTP %{http_code} at %{url_effective}\n" http://localhost:5665/
wait "$K6_PID" || true

# ---
# Step 2: keep the result. K6_WEB_DASHBOARD_EXPORT writes the whole dashboard
# into ONE self-contained HTML file at the end of the run: charts, data and all.
# You can mail it, attach it to a ticket, or publish it from a pipeline.
# K6_WEB_DASHBOARD_PERIOD is how often a data point is drawn (default 10s).
# For a short test use 1s-2s, or the charts have three dots on them.
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=../samples/web-dashboard-report.html \
K6_WEB_DASHBOARD_PERIOD=2s \
  k6 run --quiet -e ERROR_EVERY=20 "$SCRIPT" || echo "k6 exit code: $? (99 = a threshold failed, as planned)"

# ---
# Step 3: the same thing as an output flag, if you prefer flags to variables.
# "--out web-dashboard" with key=value options. Use one style, not both.
k6 run --quiet -e DURATION=10s \
  --out "web-dashboard=export=../samples/web-dashboard-report-flag.html&period=2s" \
  "$SCRIPT" >/dev/null || true

# --- keep
# Plumbing (arguments, printing). Already in the file, not typed on camera.
ls -la ../samples/web-dashboard-report*.html
