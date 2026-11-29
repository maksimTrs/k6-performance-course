#!/usr/bin/env bash
# Wait until a URL answers 2xx, or give up.
#
#   ci/scripts/wait_for.sh http://localhost:3333/ready 60
#
# Why a script and not `docker compose up --wait`: --wait needs a healthcheck,
# and a healthcheck runs INSIDE the container. The QuickPizza image has no shell
# and no curl, so nothing can run inside it. Polling from outside always works.
set -euo pipefail

URL="${1:?usage: wait_for.sh <url> [timeout-seconds]}"
TIMEOUT="${2:-60}"

for ((i = 1; i <= TIMEOUT; i++)); do
  if curl --silent --fail --max-time 2 --output /dev/null "$URL"; then
    echo "ready after ${i}s: $URL"
    exit 0
  fi
  sleep 1
done

echo "not ready after ${TIMEOUT}s: $URL" >&2
exit 1
