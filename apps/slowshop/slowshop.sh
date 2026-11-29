#!/usr/bin/env bash
# Small helper around docker compose and the admin API.
#   ./slowshop.sh up                 build and start (app, postgres, redis, supplier)
#   ./slowshop.sh up-telemetry       same, with the OpenTelemetry and Pyroscope agents attached
#   ./slowshop.sh down               stop, keep the database
#   ./slowshop.sh wipe               stop and delete the database volume
#   ./slowshop.sh restart            restart only the app (clears every fault)
#   ./slowshop.sh reset              POST /admin/reset: reseed the data, clear every fault
#   ./slowshop.sh faults             show the fault switches
#   ./slowshop.sh on  <fault>        switch a fault on
#   ./slowshop.sh off <fault>        switch a fault off
#   ./slowshop.sh logs               follow the app log
#   ./slowshop.sh psql               open psql in the database container
set -euo pipefail
cd "$(dirname "$0")"
BASE="${BASE_URL:-http://localhost:8081}"
DC="docker compose -p slowshop"

wait_healthy() {
  printf 'Waiting for %s/health ' "$BASE"
  for _ in $(seq 1 90); do
    if curl -sf -m 2 "$BASE/health" >/dev/null; then echo " ok"; return 0; fi
    printf '.'; sleep 2
  done
  echo " not healthy, see: $DC logs app"; return 1
}
switch() { curl -s -X PUT "$BASE/admin/faults/$1" -H 'Content-Type: application/json' -d "{\"enabled\":$2}"; echo; }

case "${1:-}" in
  up)            $DC up -d --build; wait_healthy ;;
  up-telemetry)  OTEL_ENABLED=true PYROSCOPE_ENABLED=true $DC up -d --build; wait_healthy ;;
  down)          $DC down ;;
  wipe)          $DC down -v ;;
  restart)       $DC restart app; wait_healthy ;;
  reset)         curl -s -X POST "$BASE/admin/reset"; echo ;;
  faults)        curl -s "$BASE/admin/faults"; echo ;;
  on)            switch "${2:?fault name}" true ;;
  off)           switch "${2:?fault name}" false ;;
  logs)          $DC logs -f app ;;
  psql)          $DC exec postgres psql -U slowshop slowshop ;;
  *)             sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//' ;;
esac
