#!/usr/bin/env bash
# Database view: slow query log, EXPLAIN, pg_stat_statements
# Run:  ./10_database_view.sh
# The trace said "the SELECT on orders takes 40 ms". The database can say
# WHY. Three tools, all built into Postgres:
#   pg_stat_statements   which statements cost the most, in total
#   the slow query log   each single slow statement, as it happens
#   EXPLAIN              how the database decided to run one statement

# --- keep
# Setup that is not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
source ../../../stack/observability/k6-otel.env
export BASE_URL="${BASE_URL:-http://localhost:8081}"
TESTID="db-demo-$(date +%H%M%S)"
# SlowShop's Postgres is published on host port 5433.
sql() { PGPASSWORD=slowshop psql -h localhost -p 5433 -U slowshop -d slowshop -X -q -P pager=off "$@"; }

# ---
# Tool 1, part one: reset the statement statistics. pg_stat_statements
# counts since the last reset, so reset right BEFORE the test and what
# you read afterwards is this test only. (It is an extension: SlowShop's
# compose file loads it with shared_preload_libraries.)
echo "== reset pg_stat_statements"
sql -c "CREATE EXTENSION IF NOT EXISTS pg_stat_statements;" -c "SELECT pg_stat_statements_reset() IS NOT NULL AS reset;"

# ---
# Tool 2, part one: switch the slow query log on. Every statement that
# takes longer than 20 ms is written to the server log with its duration.
# ALTER SYSTEM changes the setting, pg_reload_conf() applies it without
# a restart. On a real system start high (500 ms) and go down: logging
# every statement of a busy database is itself a load.
echo "== slow query log: on, threshold 20 ms"
sql -c "ALTER SYSTEM SET log_min_duration_statement = '20ms';" -c "SELECT pg_reload_conf();"
sleep 1
sql -c "SHOW log_min_duration_statement;"

# ---
# The test: 10 users read their order history for 30 seconds, with the
# missing_index fault ON (SlowShop drops the index on orders.user_id).
# KEEP_FAULT=1 leaves the index missing after the run so we can look.
echo "== load with the fault ON (testid $TESTID)"
k6 run --quiet -o opentelemetry --tag "testid=$TESTID" -e FAULT=on -e KEEP_FAULT=1 10_db_load.js 2>&1 |
  grep -E "http_req_duration\.|http_reqs|✓|✗" | cut -c1-140

# ---
# Tool 1, part two: read the statistics. One row per KIND of statement:
# the values are replaced by $1, $2, so a million different user ids are
# one row. Sort by total time: the top row is where the database spent
# its life during the test. mean_ms shows whether it is "slow each time"
# or "fast but called far too often".
echo; echo "== pg_stat_statements: top 5 by total time"
sql -c "SELECT calls, round(total_exec_time::numeric, 0) AS total_ms, round(mean_exec_time::numeric, 2) AS mean_ms, rows, left(query, 90) AS query
        FROM pg_stat_statements WHERE query NOT LIKE '%pg_stat%' ORDER BY total_exec_time DESC LIMIT 5;"

# ---
# Tool 2, part two: the slow query log. Postgres wrote the lines to its
# own log; Alloy ships the container's output to Loki, so we can read
# them next to everything else. Each line has the real duration and the
# real parameter values of ONE execution.
sleep 3
QUERY='{container="slowshop-postgres-1"} |= "duration:" |= "FROM orders WHERE user_id"'
echo "== slow query log lines in Loki: $QUERY"
curl -s -G localhost:3100/loki/api/v1/query_range --data-urlencode "query=$QUERY" --data-urlencode "start=$(( $(date +%s) - 120 ))000000000" --data-urlencode "limit=1000" |
  jq -r '[.data.result[].values[][1]] | "   \(length) lines in the last 2 minutes; two of them:", (.[:2][] | "    " + .[:170])'

# ---
# Tool 3: EXPLAIN. Take the slow statement and ask the database for its
# plan. ANALYZE really runs it and adds true times; BUFFERS adds how many
# 8 kB pages it had to read. Read the plan from the inside out.
# "Seq Scan on orders ... Rows Removed by Filter" means: read the whole
# table, throw nearly all of it away.
echo; echo "== is the index there right now?"
sql -c "SELECT count(*) AS idx_orders_user_id_exists FROM pg_indexes WHERE indexname = 'idx_orders_user_id';"
echo "== EXPLAIN without the index"
# ---
# A safe way to see a plan "as if the index did not exist", whatever
# state the database is in: drop it inside a transaction, EXPLAIN, and
# ROLLBACK. Nothing is changed for anyone else. (The drop holds a lock
# on the table for those few milliseconds; fine here, think twice on a
# busy production table.)
sql <<'SQL'
BEGIN;
DROP INDEX IF EXISTS idx_orders_user_id;
EXPLAIN (ANALYZE, BUFFERS) SELECT id, status, total, created_at FROM orders WHERE user_id = 4242 ORDER BY id DESC LIMIT 20;
ROLLBACK;
SQL

# ---
# The fix, and the proof. Switching the fault off makes SlowShop create
# the index again. Same statement, same EXPLAIN: now an "Index Scan", a
# handful of pages, a fraction of a millisecond. Always re-run EXPLAIN
# after a fix; an index the planner does not use is only extra work on
# every insert.
echo "== switch the fault off (CREATE INDEX), EXPLAIN again"
curl -s -o /dev/null -X PUT -H "Content-Type: application/json" -d '{"enabled":false}' "$BASE_URL/admin/faults/missing_index"
sql -c "CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);" \
    -c "EXPLAIN (ANALYZE, BUFFERS) SELECT id, status, total, created_at FROM orders WHERE user_id = 4242 ORDER BY id DESC LIMIT 20;"

# ---
# Clean up: put the slow query log back to off (-1). A debugging setting
# left on in a shared database is the next person's mystery.
echo "== slow query log: off"
sql -c "ALTER SYSTEM RESET log_min_duration_statement;" -c "SELECT pg_reload_conf();"
sleep 1
sql -c "SHOW log_min_duration_statement;"
echo "Grafana: dashboard 'Database (Postgres)', panels 'Rows read by sequential scans' and 'Top statements by time'."
