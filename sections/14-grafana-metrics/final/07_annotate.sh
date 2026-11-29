#!/usr/bin/env bash
# The same annotation from the shell, around any k6 command
# Run:  ./07_annotate.sh annot-shell k6 run -o opentelemetry 04_small_load.js
# Use this form in a CI pipeline, or when the test script is not yours to edit.
# First argument: the test id. Everything after it: the command to wrap.

# --- keep
# Imports and settings. Already in the file, not typed on camera.
set -uo pipefail
TESTID="$1"; shift
GRAFANA="${GRAFANA_URL:-http://localhost:3000}"
AUTH=(); [ -n "${GRAFANA_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $GRAFANA_TOKEN")

# ---
# Start time in milliseconds. "date +%s" gives seconds; Grafana wants ms.
START_MS=$(($(date +%s) * 1000))

# ---
# Run the wrapped command exactly as given, with the test id added as a
# tag. Remember its exit code: a failed threshold must still fail the
# pipeline after we have written the annotation.
"$@" --tag "testid=$TESTID"
CODE=$?

# ---
# One request creates the whole band: time AND timeEnd together.
# The text says how the run ended, so the note is useful on its own.
END_MS=$(($(date +%s) * 1000))
RESULT="passed"; [ "$CODE" -ne 0 ] && RESULT="FAILED (exit $CODE)"
curl -s -X POST "$GRAFANA/api/annotations" -H "Content-Type: application/json" "${AUTH[@]}" \
  -d "{\"time\": $START_MS, \"timeEnd\": $END_MS, \"tags\": [\"k6\", \"testid:$TESTID\"], \"text\": \"k6 test $TESTID $RESULT\"}"
echo

# ---
# Hand the test's own exit code back to whoever called us.
exit "$CODE"
