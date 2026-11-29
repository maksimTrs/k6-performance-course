#!/usr/bin/env bash
# Runs the fault probe with each fault OFF and then ON, and prints one JSON line per run.
#   ./perf/measure_faults.sh                 all nine faults
#   ./perf/measure_faults.sh n_plus_one      just one
# Needs: k6, curl, SlowShop on localhost:8081. Each run is 20 virtual users for 20 seconds.
set -euo pipefail
BASE="${BASE_URL:-http://localhost:8081}"
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$DIR/out"; mkdir -p "$OUT"
FAULTS=("$@")
[ ${#FAULTS[@]} -eq 0 ] && FAULTS=(n_plus_one missing_index small_pool thread_starve memory_leak slow_supplier cache_stampede lock_contention rate_limit)

switch() { curl -s -o /dev/null -X PUT "$BASE/admin/faults/$1" -H 'Content-Type: application/json' -d "{\"enabled\":$2}"; }
# A few server-side numbers a student would look at, taken at the end of a run.
server_side() {
  curl -s "$BASE/actuator/prometheus" | awk '
    /^hikaricp_connections_pending/        {pending=$NF}
    /^hikaricp_connections_max/            {max=$NF}
    /^hikaricp_connections_timeout_total/  {timeouts=$NF}
    /^jvm_threads_states_threads.*blocked/ {blocked=$NF}
    /^jvm_threads_states_threads.*state="waiting"/ {waiting=$NF}
    /^jvm_memory_used_bytes.*area="heap"/  {heap+=$NF}
    /^jvm_gc_pause_seconds_sum/            {gc+=$NF}
    /^process_uptime_seconds/              {uptime=$NF}
    /^slowshop_leak_bytes/                 {leak=$NF}
    /^slowshop_rate_limited_total/         {limited=$NF}
    END {printf "{\"pool_max\":%d,\"pool_pending\":%d,\"pool_timeouts\":%d,\"threads_blocked\":%d,\"threads_waiting\":%d,\"heap_mb\":%d,\"leak_mb\":%d,\"rate_limited\":%d,\"gc_pause_total_s\":%.2f,\"uptime_s\":%d}\n", max, pending, timeouts, blocked, waiting, heap/1048576, leak/1048576, limited, gc, uptime}'
}

wait_healthy() { for _ in $(seq 1 60); do curl -sf -m 2 "$BASE/health" >/dev/null && return 0; sleep 1; done; return 1; }

for f in "${FAULTS[@]}"; do
  for state in off on; do
    wait_healthy
    [ "$state" = on ] && switch "$f" true
    sleep 1
    k6 run --quiet -e FAULT="$f" -e LABEL="$state" -e BASE_URL="$BASE" "$DIR/fault_probe.js" 2>/dev/null | tail -1 | tee "$OUT/${f}_${state}.json"
    wait_healthy   # memory_leak ends with a restart; wait for the new JVM before reading its numbers
    # Server numbers are read while the fault is still on.
    echo "  server: $(server_side)" | tee "$OUT/${f}_${state}.server.json"
  done
  switch "$f" false
  sleep 3
done
