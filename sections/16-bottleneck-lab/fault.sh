#!/usr/bin/env bash
# Switch a planted fault. "off" is how we "deploy the fix" in this lab.
#   bash fault.sh on n_plus_one | bash fault.sh off n_plus_one | bash fault.sh list | bash fault.sh alloff
set -euo pipefail
BASE="${BASE_URL:-http://localhost:8081}"
case "${1:-list}" in
  on|off)
    [ "$1" = on ] && V=true || V=false
    curl -s -o /dev/null -w "fault $2 -> $1 (HTTP %{http_code})\n" -X PUT "$BASE/admin/faults/$2" \
      -H 'Content-Type: application/json' -d "{\"enabled\":$V}" ;;
  alloff)
    for f in $(curl -s "$BASE/admin/faults" | tr -d '{}"' | tr ',' '\n' | awk -F: '$2=="true"{print $1}'); do
      bash "$0" off "$f"; done ;;
  list) curl -s "$BASE/admin/faults"; echo ;;
esac
