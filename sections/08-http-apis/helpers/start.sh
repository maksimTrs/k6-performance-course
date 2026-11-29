#!/usr/bin/env bash
# Starts the Section 8 helper server in the background (http 18100, https 18101).
set -euo pipefail
cd "$(dirname "$0")"
[ -f certs/server.crt ] || ./make-cert.sh
if curl -s -o /dev/null localhost:18100/health; then echo "helper already running"; exit 0; fi
nohup node helper-server.js > helper.log 2>&1 &
echo $! > helper.pid
sleep 1
curl -s localhost:18100/health && echo
curl -sk https://localhost:18101/health && echo
