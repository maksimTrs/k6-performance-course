#!/usr/bin/env bash
# Prepares the "sale-candidate" release: SlowShop with two hidden faults.
# SPOILER below. Find them with your test before you read on.
#
#
#
#
#
#
#
#
#
#
#   bash capstone/plant_release.sh          faults on  (the release under test)
#   bash capstone/plant_release.sh fixed    faults off (the release after your two fixes)
set -euo pipefail
BASE="${BASE_URL:-http://localhost:8081}"
STATE=true
[ "${1:-}" = "fixed" ] && STATE=false
for FAULT in missing_index slow_supplier; do
  curl -s -o /dev/null -X PUT "$BASE/admin/faults/$FAULT" -H 'Content-Type: application/json' -d "{\"enabled\":$STATE}"
done
[ "$STATE" = true ] && echo "release sale-candidate is deployed" || echo "release sale-candidate-fixed is deployed"
