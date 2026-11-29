#!/usr/bin/env bash
# Assignment helper: plants one fault at random and keeps its name out of sight.
#   bash assignments/mystery.sh plant | reveal | fix
# (memory_leak is left out: it needs a soak to show, the probe is 60 seconds.)
set -euo pipefail
BASE="${BASE_URL:-http://localhost:8081}"
STATE="${TMPDIR:-/tmp}/slowshop_mystery_fault"
FAULTS="n_plus_one missing_index small_pool thread_starve slow_supplier cache_stampede lock_contention rate_limit"
switch() {
  curl -s -o /dev/null -X PUT "$BASE/admin/faults/$1" -H 'Content-Type: application/json' -d "{\"enabled\":$2}"
}
case "${1:-plant}" in
  plant)
    for F in $FAULTS memory_leak; do switch "$F" false; done
    PICK=$(echo "$FAULTS" | tr ' ' '\n' | awk -v seed="$(date +%s)" 'BEGIN { srand(seed) } { a[NR] = $0 } END { print a[int(rand() * NR) + 1] }')
    switch "$PICK" true
    echo "$PICK" > "$STATE"
    echo "a fault is planted. Run the probe." ;;
  reveal) echo "the fault was: $(cat "$STATE")" ;;
  fix) switch "$(cat "$STATE")" false; echo "fixed: $(cat "$STATE")" ;;
esac
