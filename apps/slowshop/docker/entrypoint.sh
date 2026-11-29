#!/bin/sh
# Starts a jar with or without the two agents. Both are OFF unless the env says "true",
# so the same image runs bare (no telemetry) or fully instrumented, with no code change.
set -e
AGENTS=""
if [ "${OTEL_ENABLED:-false}" = "true" ]; then
  AGENTS="$AGENTS -javaagent:/opt/agents/opentelemetry-javaagent.jar"
  echo "OpenTelemetry Java agent ON -> ${OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4317} as service ${OTEL_SERVICE_NAME:-unknown}"
fi
if [ "${PYROSCOPE_ENABLED:-false}" = "true" ]; then
  AGENTS="$AGENTS -javaagent:/opt/agents/pyroscope.jar"
  echo "Pyroscope Java agent ON -> ${PYROSCOPE_SERVER_ADDRESS:-http://localhost:4040} as ${PYROSCOPE_APPLICATION_NAME:-unknown}"
fi
# shellcheck disable=SC2086
exec java $JAVA_OPTS $AGENTS "$@"
