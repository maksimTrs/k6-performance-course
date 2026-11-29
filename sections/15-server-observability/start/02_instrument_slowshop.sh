#!/usr/bin/env bash
# Run file: Start SlowShop with the agents, then prove all four signals arrive
# Run:  ./02_instrument_slowshop.sh            restart SlowShop with 02_otel_agent.env, then verify
#       ./02_instrument_slowshop.sh verify     only verify (SlowShop already runs instrumented)
# BASE_URL picks the instance to verify (default http://localhost:8081).

# --- keep
# Setup that is not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
BASE_URL="${BASE_URL:-http://localhost:8081}"
REPO="$(cd ../../.. && pwd)"
EXT=agents/pyroscope-otel-javaagent-extension.jar
EXT_URL=https://github.com/grafana/otel-profiling-java/releases/download/v2.1.4/pyroscope-otel-javaagent-extension.jar
json() { python3 -c "import json,sys; d=json.load(sys.stdin); $1"; }

if [ "${1:-}" != "verify" ]; then
  # ---
  # One-time download: the extension that links profiles to spans.
  # The two agents themselves are already inside the SlowShop image.


  # ---
  # Recreate only the "app" container with our override on top of
  # SlowShop's own compose file. The database and Redis keep running and
  # keep their data. Then wait until the app answers.

  # ---
  # The start-up log shows both agents loading before Spring starts.


# ---
# Make one request we can find again: we choose the trace id ourselves
# and send it in the traceparent header, plus a test id as baggage.


# ---
# Signal 1, traces. Ask Tempo for our trace id and print every span:
# the HTTP request, the SQL statements, the call to the supplier service.
# We wrote none of these spans; the agent did. Note testid on each one.


# ---
# Signal 2, metrics. The agent measures every HTTP request the server
# handles and the JVM itself.


# ---
# Signal 3, logs. The log line carries the trace id and our test id as
# fields, although the application only called log.warn("FAULT ...").


# ---
# Signal 4, profiles. Ask Pyroscope which applications it has, and which
# kinds of profile for slowshop: cpu, memory allocations, locks.
