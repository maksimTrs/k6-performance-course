#!/usr/bin/env bash
# Stops the helper server started by start.sh.
cd "$(dirname "$0")"
[ -f helper.pid ] && kill "$(cat helper.pid)" 2>/dev/null && rm -f helper.pid && echo "helper stopped"
