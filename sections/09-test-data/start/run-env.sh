#!/usr/bin/env bash
# Helper for the environment-config lesson: load one environment's .env file, then run k6.
# Usage: ./run-env.sh <environment> <script.js> [extra k6 flags]
# k6 does NOT read .env files by itself. The shell does it here.
set -euo pipefail
cd "$(dirname "$0")"
ENV_NAME="${1:?usage: ./run-env.sh <environment> <script.js>}"; shift
ENV_FILE="env/${ENV_NAME}.env"
[ -f "$ENV_FILE" ] || ENV_FILE="env/${ENV_NAME}.env.example"
echo "loading ${ENV_FILE}"
# set -a exports every variable the file defines, so k6 can see it in __ENV.
set -a; . "./${ENV_FILE}"; set +a
exec k6 run "$@"
