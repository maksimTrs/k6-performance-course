#!/usr/bin/env bash
# Prints the server-side evidence for one fault, from three places a tester can
# always reach: the app's own metrics (actuator), the database (psql) and the
# shared Prometheus/Tempo. Run it RIGHT AFTER (or during) a test.
#   bash evidence.sh n_plus_one        bash evidence.sh reset   (zero the SQL statistics before a run)
set -uo pipefail
BASE="${BASE_URL:-http://localhost:8081}"; PROM="${PROM_URL:-http://localhost:9090}"; TEMPO="${TEMPO_URL:-http://localhost:3200}"
PG="${PG_CONTAINER:-slowshop-postgres-1}"
sql() { docker exec "$PG" psql -U slowshop -d slowshop -X -q -P pager=off -c "$1" 2>&1; }
# one actuator metric, with the labels nobody needs on screen removed
metric() { curl -s "$BASE/actuator/prometheus" | grep -E "$1" | grep -v '^#' | sed -E 's/(application|error|exception|outcome|client_name|pool|name)="[^"]*",?//g; s/,\}/}/; s/\{\}//' | head -"${2:-6}"; }
prom() { curl -s "$PROM/api/v1/query" --data-urlencode "query=$1" | python3 -c '
import sys, json
for r in json.load(sys.stdin)["data"]["result"][:8]:
    lab = ",".join(f"{k}={v}" for k, v in r["metric"].items() if k not in ("__name__","job","instance","service_name","application"))
    print(f"   {float(r["value"][1]):12.2f}  {lab}")'; }
top_sql() { sql "SELECT calls, round(total_exec_time::numeric,0) AS total_ms, round(mean_exec_time::numeric,2) AS mean_ms, left(regexp_replace(query, '\s+', ' ', 'g'), 90) AS query FROM pg_stat_statements WHERE query NOT ILIKE '%pg_stat%' ORDER BY ${1:-total_exec_time} DESC LIMIT 5"; }
slow_trace() { curl -s -G "$TEMPO/api/search" --data-urlencode "q={resource.service.name=\"slowshop\" && name=~\"$1\" && duration>${2:-0ms}}" --data-urlencode "limit=20" | python3 -c '
import sys, json
t = sorted(json.load(sys.stdin).get("traces", []), key=lambda x: -x.get("durationMs", 0))[:3]
for x in t: print("   trace", x["traceID"], x.get("durationMs"), "ms", x.get("rootTraceName"))
if not t: print("   (no traces found)")' 2>/dev/null || echo "   (Tempo not reachable)"; }

# traces of the last hour that contain more than N client spans (outgoing calls: SQL, Redis, HTTP)
many_spans() { curl -s -G "$TEMPO/api/search" --data-urlencode "q={resource.service.name=\"slowshop\" && kind=client} | count() > $1" --data-urlencode "limit=3" \
    --data-urlencode "start=$(( $(date +%s) - 3600 ))" --data-urlencode "end=$(date +%s)" | python3 -c '
import sys, json
t = json.load(sys.stdin).get("traces", [])
for x in t[:3]: print("   trace", x["traceID"], x.get("rootTraceName"), x.get("durationMs"), "ms, outgoing calls in this one request:", [s.get("matched") for s in x.get("spanSets", [])])
if not t: print("   (no such trace)")' 2>/dev/null || echo "   (Tempo not reachable)"; }

case "${1:?fault name or reset}" in
  reset) sql "SELECT pg_stat_statements_reset()" >/dev/null; sql "SELECT pg_stat_reset()" >/dev/null; echo "SQL statistics reset" ;;
  n_plus_one)
    echo "# SQL: statements by number of CALLS (dashboard: Database (Postgres) > Top statements by calls per second)"; top_sql calls
    echo "# Traces: requests with more than 50 database calls in ONE trace (TraceQL: {kind=client} | count() > 50). Open one in Grafana > Explore > Tempo"; many_spans 50 ;;
  missing_index)
    echo "# SQL: indexes on orders"; sql "SELECT indexname FROM pg_indexes WHERE tablename='orders'"
    echo "# SQL: the plan (Seq Scan = no index is used)"; sql "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF) SELECT id,status,total,created_at FROM orders WHERE user_id = 2001 ORDER BY created_at DESC LIMIT 20"
    echo "# SQL: sequential scans on orders since reset (dashboard: Database > Sequential scans per second, by table)"; sql "SELECT relname, seq_scan, seq_tup_read, idx_scan FROM pg_stat_user_tables WHERE relname='orders'" ;;
  small_pool)
    echo "# actuator: the pool (dashboard: SlowShop service > Database connection pool (HikariCP))"; metric '^hikaricp_connections(_max|_active|_pending|_timeout_total)?[{ ]' 8
    echo "# actuator: time waiting for a connection"; metric '^hikaricp_connections_acquire_seconds_(sum|count|max)' 4
    echo "# SQL: who holds the connections"; sql "SELECT state, count(*), max(round(extract(epoch from now()-query_start)::numeric,1)) AS oldest_s FROM pg_stat_activity WHERE datname='slowshop' AND pid<>pg_backend_pid() GROUP BY state" ;;
  thread_starve)
    echo "# actuator: JVM threads by state (dashboard: SlowShop service > Threads by state, App executor)"; metric '^jvm_threads_states_threads' 8
    echo "# actuator: Tomcat worker threads busy"; metric '^tomcat_threads_(busy|config_max)_threads' 2
    echo "# CPU of the app while it is 'slow' (dashboard: SlowShop service > CPU). 1.0 = all cores"; metric '^process_cpu_usage' 1
    curl -s -H 'Accept: text/plain' "$BASE/actuator/threaddump" > /tmp/a9_threaddump.txt
    echo "# thread dump: threads sleeping inside the small pool : $(grep -c 'ProductController.lambda' /tmp/a9_threaddump.txt)"
    echo "# thread dump: request threads waiting for that pool  : $(grep -c 'ProductController.get' /tmp/a9_threaddump.txt)"
    grep -B3 -A3 -m1 'ProductController.get' /tmp/a9_threaddump.txt | cut -c1-120 ;;
  memory_leak)
    echo "# actuator: heap and the leak gauge (dashboard: SlowShop service > Heap, GC pause time per second)"; metric '^slowshop_leak_bytes' 1
    curl -s "$BASE/actuator/prometheus" | awk '/^jvm_memory_used_bytes.*area="heap"/ {u+=$NF} /^jvm_memory_max_bytes.*area="heap"/ && $NF > 0 {m+=$NF} END {printf "heap used %d MB of %d MB\n", u/1048576, m/1048576}'
    metric '^jvm_gc_pause_seconds_(count|sum)' 6
    echo "# Prometheus: heap in use (MB), lowest value per minute for the last 4 minutes. In a healthy app the lows stay level."
    for AGO in 3 2 1 0; do prom "min_over_time(sum(jvm_memory_used_bytes{job=\"slowshop-actuator\",area=\"heap\"})[1m:5s] offset ${AGO}m) / 1048576"; done ;;
  slow_supplier)
    echo "# actuator: outgoing calls to the supplier (dashboard: SlowShop service > Outgoing HTTP (supplier) p95)"; metric '^http_client_requests_seconds_(count|sum|max)' 6
    echo "# actuator: Tomcat threads busy (they all wait for the supplier)"; metric '^tomcat_threads_(busy|config_max)_threads' 2
    echo "# Traces: the long span is the CLIENT call to supplier, not our code"; slow_trace "GET /api/products/.*recommendations" 1s ;;
  cache_stampede)
    echo "# actuator: cache hits and misses (many misses per expiry = stampede)"; metric '^slowshop_report_cache_total' 2
    echo "# SQL: the heavy report query: how many times did it run?"; top_sql total_exec_time ;;
  lock_contention)
    echo "# actuator: threads BLOCKED on a monitor (dashboard: SlowShop service > Threads by state)"; metric '^jvm_threads_states_threads.*(blocked|runnable)' 2
    echo "# thread dump: who waits for which lock (flame graph: Grafana > Explore > Pyroscope > slowshop > lock profile)"
    curl -s -H 'Accept: text/plain' "$BASE/actuator/threaddump" > /tmp/a9_threaddump.txt
    echo "# thread dump: threads in state BLOCKED: $(grep -c 'State: BLOCKED' /tmp/a9_threaddump.txt)"
    grep -A4 -m1 'State: BLOCKED' /tmp/a9_threaddump.txt | cut -c1-120
    grep -m2 -E 'waiting to lock|locked <' /tmp/a9_threaddump.txt | cut -c1-120 ;;
  rate_limit)
    echo "# actuator: requests answered with 429"; metric '^slowshop_rate_limited_total' 1
    echo "# actuator: server-side request counts by status"; curl -s "$BASE/actuator/prometheus" | grep '^http_server_requests_seconds_count' | grep -E 'status="(429|200)"' | head -4 ;;
  *) echo "unknown fault $1"; exit 2 ;;
esac
