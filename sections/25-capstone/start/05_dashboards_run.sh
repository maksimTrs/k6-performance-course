#!/usr/bin/env bash
# Capstone: dashboards for the run
# Run:  bash 05_dashboards_run.sh [profile, default short]
# Runs the capstone test so that it can be WATCHED: metrics go to the course stack,
# the run has a unique id, and the script prints the dashboard links for exactly this run.

# --- keep
# Setup that is not typed on camera.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
PROFILE="${1:-short}"
GRAFANA="${GRAFANA_URL:-http://localhost:3000}"
mkdir -p "$ROOT/capstone/results"

# ---
# The run id. Unique per run, readable by a person, sortable by time.
# Everything we send carries it as the tag "testid", and the result file
# gets the same name. One id links the summary, the metrics and the report.


# ---
# Where the metrics go. The stack ships a file with the OpenTelemetry
# settings for k6 (endpoint localhost:4317, prefix k6_, native histograms).
# "set -a" exports every variable the file defines.


# ---
# The run. Three things are added to the plain "k6 run":
#   --out opentelemetry   live metrics for Grafana
#   --tag testid=...      the id on every metric
#   --summary-export      the end-of-test numbers as a file for the gate and the report


# ---
# Links with the time range of THIS run filled in. Open the k6 dashboard
# first (what did users get), then the service (what did the app do), then
# the database. Same order as the evidence trail in the bottleneck lab.


# ---
# Prove that the metrics arrived: ask Prometheus for the request count of
# this testid. A dashboard that is empty because nothing was sent looks the
# same as a dashboard for a system with no traffic.
