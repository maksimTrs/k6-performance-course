#!/usr/bin/env bash
# What did Prometheus actually receive?
# Run:  ./03_what_arrived.sh otel-first-run
# Run it right after 03_otel_output.js. It asks Prometheus four questions
# with curl, so you see the raw answers before any dashboard hides them.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -euo pipefail
TESTID="${1:-otel-first-run}"
PROM="${PROM_URL:-http://localhost:9090}"
q() { curl -s -G "$PROM/api/v1/query" --data-urlencode "query=$1"; }

# ---
# Question 1: which metric names arrived for this run?
# Every k6 tag became a label, so we can ask for "all series that carry
# testid=<our run>" and print only their names.


# ---
# Question 2: what labels does one request counter have?
# Look for: name, method, status, scenario, testid (your tags) and
# job="k6", service_name="k6" (added because k6 calls itself the service "k6").


# ---
# Question 3: how does a Rate metric look?
# http_req_failed is a Rate in k6. Over OpenTelemetry it is ONE counter
# with a label "condition": nonzero = the failed ones, zero = the good ones.
# The failure rate is nonzero divided by both. If nothing failed, the
# nonzero series does not exist at all; "or vector(0)" covers that.


# ---
# Question 4: a Trend. By default it is a histogram with 15 fixed buckets
# (0, 5, 10, 25, 50, 75, 100, 250, 500 ... 10000 ms). Count how many
# requests fell under each edge. Remember this list: the native histograms lesson is about
# why it is too coarse.
import json,sys
