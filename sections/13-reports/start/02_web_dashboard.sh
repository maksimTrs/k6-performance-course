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


# ---
# Prove it is alive: ask the dashboard port for its page while the test is running.
# Common mistake: looking for it after the run finished. The port is closed by then.


# ---
# Step 2: keep the result. K6_WEB_DASHBOARD_EXPORT writes the whole dashboard
# into ONE self-contained HTML file at the end of the run: charts, data and all.
# You can mail it, attach it to a ticket, or publish it from a pipeline.
# K6_WEB_DASHBOARD_PERIOD is how often a data point is drawn (default 10s).
# For a short test use 1s-2s, or the charts have three dots on them.


# ---
# Step 3: the same thing as an output flag, if you prefer flags to variables.
# "--out web-dashboard" with key=value options. Use one style, not both.


# --- keep
# Plumbing (arguments, printing). Already in the file, not typed on camera.
ls -la ../samples/web-dashboard-report*.html
