#!/usr/bin/env bash
# Runs every lesson of Section 15 once, writes RUNLOG.md (real commands, real output tails)
# and saves the Grafana screenshots to screens/. About 14 minutes.
#   ./verify.sh
# Needs: the stack up, SlowShop running WITH final/02_otel_agent.env (lesson 15.2), k6 v2.4, Chrome, psql.
# On the shared build box the instrumented copy runs on another port:
#   BASE_URL=http://localhost:18081 ACT_INSTANCE=a7-slowshop SLOWSHOP_INSTANCE=a7-slowshop ./verify.sh
set -uo pipefail
cd "$(dirname "$0")"
SEC="$(pwd)"; STACK="$SEC/../../stack/observability"; SHOT="$STACK/tools/screenshot.sh"; EXPLORE="$STACK/tools/explore_url.py"
LOG="$SEC/RUNLOG.md"; mkdir -p "$SEC/screens"
export BASE_URL="${BASE_URL:-http://localhost:8081}"
ACT_INSTANCE="${ACT_INSTANCE:-slowshop}"
export SLOWSHOP_INSTANCE="${SLOWSHOP_INSTANCE:-}"
ms() { echo $(($(date +%s) * 1000)); }
K6ENV='source ../../../stack/observability/k6-otel.env'
SUMMARY='grep -E "http_req_duration\.|http_req_failed|http_reqs|dropped|✓|✗|↳|level=(warn|error)|SLOW|p\(9" | cut -c1-170'

h() { printf '\n## %s\n\n' "$1" >>"$LOG"; echo ">>> $1"; }
note() { printf '%s\n\n' "$1" >>"$LOG"; }
run() {
  local keep="$1"; shift
  { echo '```console'; echo "\$ $*"; (cd "$SEC/final" && eval "$*") 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | tail -n "$keep" | cut -c1-200; echo '```'; echo; } >>"$LOG"
}
shot() {
  local out; out="$("$SHOT" "$SEC/screens/$1" "$2" "${3:-1920}" "${4:-1300}" "${5:-14000}" 2>&1)"
  printf 'Screenshot `screens/%s` (%s bytes)\n\n' "$1" "${out%% *}" >>"$LOG"
}
shop() { echo "/d/slowshop-service/x?var-instance=$ACT_INSTANCE&from=$1&to=$2${3:-}"; }
k6dash() { echo "/d/k6-test-run/x?var-testid=$1&from=$2&to=$3"; }

cat >"$LOG" <<EOF
# Section 15 run log

Produced by \`verify.sh\` on the build box on $(date -u +"%Y-%m-%d %H:%M UTC"). Every block is a real command and
the real tail of its output. $(k6 version | head -1). Target: \`$BASE_URL\` (Micrometer instance label \`$ACT_INSTANCE\`).

The build box is shared. The instrumented SlowShop used here is a second copy of agent 1's image started with
\`final/02_otel_agent.env\` on port 18081 (same Postgres and Redis, its own supplier stub), because the copy on
8081 is restarted and has faults flipped by other agents. Panels fed by OpenTelemetry metrics
(\`service_name="slowshop"\`) therefore also contain the other copy's traffic; Micrometer panels are filtered
to this copy with the dashboard's Instance variable.
EOF

h "15.2 Instrumenting SlowShop with the OpenTelemetry Java agent (no code)"
run 12 "docker compose -p slowshop -f ../../../apps/slowshop/docker-compose.yml -f 02_slowshop.override.yaml config 2>/dev/null | grep -E 'COPY_FROM_BAGGAGE|OTEL_JAVAAGENT_EXTENSIONS|OTEL_ENABLED|CAPTURE_REQUEST_HEADERS|pyroscope-otel' | sort -u | head -8"
run 45 './02_instrument_slowshop.sh verify'
TRACE=$(grep -o 'trace id [0-9a-f]\{32\}' "$LOG" | tail -1 | awk '{print $3}')
shot 02_trace_from_one_curl.png "$("$EXPLORE" tempo "$TRACE" now-15m now)" 1920 1000 16000

h "15.3 Server dashboards: JVM, pool, database, Redis"
T0=$(ms)
run 22 "$K6ENV && k6 run --quiet -o opentelemetry --tag testid=server-dash-1 03_server_dashboards.js 2>&1 | $SUMMARY"
sleep 12; T1=$(ms)
shot 03_slowshop_service.png "$(shop $((T0 - 20000)) $((T1 + 10000)))" 1920 3900 18000
shot 03_database_postgres.png "/d/database-postgres/x?from=$((T0 - 20000))&to=$((T1 + 10000))" 1920 2500 16000
shot 03_redis.png "/d/redis/x?from=$((T0 - 20000))&to=$((T1 + 10000))" 1920 1300
shot 03_host_containers.png "/d/host-containers/x?from=$((T0 - 20000))&to=$((T1 + 10000))" 1920 2300 16000
shot 03_k6_side.png "$(k6dash server-dash-1 $((T0 - 20000)) $((T1 + 10000)))" 1920 2100

h "15.4 Logs in Loki, filtered to one test run"
TID="logs-demo-$(date +%H%M%S)"; T0=$(ms)
note "Run once at 60 VUs (20 buy + 40 report) on purpose: the lesson needs the 3-connection pool to be exhausted."
run 14 "$K6ENV && k6 run --quiet -o opentelemetry --tag testid=$TID --log-output=loki=http://localhost:3100/loki/api/v1/push,label.app=k6,label.testid=$TID 04_logs_one_run.js 2>&1 | grep -E 'http_req_failed|http_reqs|✓|✗|↳' | cut -c1-150"
sleep 8; T1=$(ms)
run 40 "./04_check_logs.sh $TID"
shot 04_loki_server_errors_of_one_run.png "$("$EXPLORE" loki "{service_name=\"slowshop\"} | testid=\"$TID\" | detected_level=\"error\"" $((T0 - 20000)) $((T1 + 20000)))" 1920 1300 16000
shot 04_loki_k6_own_logs.png "$("$EXPLORE" loki "{app=\"k6\", testid=\"$TID\"}" $((T0 - 20000)) $((T1 + 20000)))" 1920 1200 16000

h "15.5 Trace context from k6: finding the slow request's trace in Tempo"
T0=$(ms)
run 12 "$K6ENV && k6 run --quiet -o opentelemetry --tag testid=trace-demo-1 05_trace_context.js 2>&1 | grep -E 'SLOW|slow_requests|http_req_duration\.' | tail -8 | cut -c1-190"
sleep 10; T1=$(ms)
TRACE=$(grep -o 'trace_id=[0-9a-f]\{32\}' "$LOG" | tail -1 | cut -d= -f2)
run 40 "./05_find_traces.sh trace-demo-1 $TRACE"
shot 05_tempo_traceql_one_run.png "$("$EXPLORE" tempo '{ resource.service.name = "slowshop" && span.testid = "trace-demo-1" && span.http.route = "/api/products/{id}/recommendations" && duration > 10ms }' $((T0 - 20000)) $((T1 + 20000)))" 1920 1200 16000
shot 05_tempo_trace_logged_by_k6.png "$("$EXPLORE" tempo "$TRACE" $((T0 - 60000)) $((T1 + 60000)))" 1920 1000 16000

h "15.6 k6 native tracing: spans per scenario and iteration"
run 8 'k6 features'
T0=$(ms)
run 10 "k6 run --quiet --features native-tracing --traces-output=otel --tag testid=native-trace-1 06_native_tracing.js 2>&1 | grep -E 'level=|iterations\.\.|✓|✗' | cut -c1-190"
run 6 "k6 run --quiet --features native-tracing --traces-output=otel=http://localhost:4318,proto=http 06_native_tracing.js 2>&1 | grep -E 'feature|iterations\.\.' | cut -c1-190"
sleep 10; T1=$(ms)
note 'Tempo search needs a time range (start/end in seconds): without one it looked only at recent blocks and found nothing.'
S0=$(( T0 / 1000 - 60 )); S1=$(( $(date +%s) + 60 ))
run 30 "for i in \$(seq 1 24); do curl -s -G localhost:3200/api/search --data-urlencode 'q={ resource.service.name = \"k6\" }' --data-urlencode start=$S0 --data-urlencode end=$S1 | grep -q traceID && break; sleep 5; done; curl -s -G localhost:3200/api/search --data-urlencode 'q={ resource.service.name = \"k6\" }' --data-urlencode start=$S0 --data-urlencode end=$S1 --data-urlencode limit=3 | python3 -c \"
import json,sys,urllib.request
t = json.load(sys.stdin)['traces'][0]
print('trace', t['traceID'].zfill(32), t.get('rootServiceName'), t.get('rootTraceName'), t.get('durationMs'), 'ms')
tr = json.load(urllib.request.urlopen('http://localhost:3200/api/traces/' + t['traceID']))
rows = []
for b in tr['batches']:
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            at = {a['key']: list(a['value'].values())[0] for a in s.get('attributes', [])}
            rows.append((int(s['startTimeUnixNano']), s['name'], at.get('test.scenario', ''), at.get('test.vu', ''), at.get('test.iteration.number', ''), s.get('status', {}).get('code', '')))
for _, name, sc, vu, it, st in sorted(rows): print(f'  {name:10} scenario={sc:7} vu={vu:2} iteration={it:2} {st}')
print(len(rows), 'spans in ONE trace')\""
K6TRACE=$(grep -o '^trace [0-9a-f]\{32\}' "$LOG" | tail -1 | awk '{print $2}')
shot 06_tempo_k6_native_trace.png "$("$EXPLORE" tempo "$K6TRACE" $((T0 - 60000)) $((T1 + 60000)))" 1920 1300 16000

h "15.7 From p99 spike to trace to slow span"
T0=$(ms)
run 16 "$K6ENV && k6 run --quiet -o opentelemetry --tag testid=spike-demo-1 07_p99_to_span.js 2>&1 | $SUMMARY"
sleep 14; T1=$(ms)
run 45 './07_follow_the_spike.sh spike-demo-1'
TRACE=$(grep -o 'slowest trace: [0-9a-f]\{32\}' "$LOG" | tail -1 | awk '{print $3}')
shot 07_step1_k6_p99_spike.png "$(k6dash spike-demo-1 $((T0 - 20000)) $((T1 + 10000)))" 1920 2100
shot 07_step3_slowshop_service.png "$(shop $((T0 - 20000)) $((T1 + 10000)))" 1920 3900 18000
shot 07_step6_slow_trace.png "$("$EXPLORE" tempo "$TRACE" $((T0 - 60000)) $((T1 + 60000)))" 1920 1000 16000
shot 07_step7_logs.png "$("$EXPLORE" loki '{service_name="slowshop"} | testid="spike-demo-1" | detected_level=~"warn|error"' $((T0 - 20000)) $((T1 + 20000)))" 1920 900 16000

h "15.8 Profiles in Pyroscope: the flame graph of a load test"
T0=$(ms)
run 8 "$K6ENV && k6 run --quiet -o opentelemetry --tag testid=profile-demo-1 08_flamegraph_load.js 2>&1 | $SUMMARY"
sleep 22; T1=$(ms)
run 32 'python3 08_top_functions.py slowshop 3m cpu'
run 26 'python3 08_top_functions.py slowshop 3m lock'
shot 08_pyroscope_cpu_flamegraph.png "$("$EXPLORE" pyroscope '{service_name="slowshop"}' $((T0 - 10000)) $((T1)))" 1920 1400 18000
shot 08_pyroscope_lock_flamegraph.png "$("$EXPLORE" pyroscope '{service_name="slowshop"}' $((T0 - 10000)) $((T1)) 'mutex:delay:nanoseconds:mutex:count')" 1920 1400 18000

h "15.9 Baggage: labelling profiles by scenario"
run 4 'docker compose -p qp-profiled -f 09_quickpizza_profiled.compose.yaml up -d 2>&1 | tail -1; sleep 5; curl -s -o /dev/null -w "QuickPizza on 3353: HTTP %{http_code}\n" localhost:3353/api/quotes'
T0=$(ms)
run 8 "$K6ENV && BASE_URL=http://localhost:3353 k6 run --quiet -o opentelemetry --tag testid=baggage-demo-1 09_baggage_profiles.js 2>&1 | grep -E 'http_reqs|✓|✗' | cut -c1-150"
sleep 20; T1=$(ms)
run 10 'python3 09_profile_by_label.py quickpizza k6_scenario 3m'
run 8 'python3 09_profile_by_label.py quickpizza k6_name 3m | tail -6'
run 8 'python3 09_profile_by_label.py slowshop span_name 10m | tail -7'
shot 09_pyroscope_by_scenario.png "$("$EXPLORE" pyroscope '{service_name="quickpizza"}' $((T0 - 10000)) $((T1)) 'process_cpu:cpu:nanoseconds:cpu:nanoseconds' k6_scenario)" 1920 1400 18000
shot 09_pyroscope_order_scenario_only.png "$("$EXPLORE" pyroscope '{service_name="quickpizza", k6_scenario="order"}' $((T0 - 10000)) $((T1)))" 1920 1400 18000

h "15.10 Database view: slow query log, EXPLAIN, pg_stat_statements"
T0=$(ms)
run 95 './10_database_view.sh'
sleep 10; T1=$(ms)
shot 10_database_dashboard.png "/d/database-postgres/x?from=$((T0 - 20000))&to=$((T1 + 10000))" 1920 2500 16000
shot 10_slow_query_log_in_loki.png "$("$EXPLORE" loki '{container="slowshop-postgres-1"} |= "duration:" |= "FROM orders WHERE user_id"' $((T0 - 10000)) $((T1 + 10000)))" 1920 1100 16000

h "15.11 Exemplars: clicking from a graph to a trace"
T0=$(ms)
run 6 "$K6ENV && k6 run --quiet -o opentelemetry --tag testid=exemplar-demo-1 11_exemplars.js 2>&1 | $SUMMARY"
sleep 14; T1=$(ms)
run 20 './11_show_exemplars.sh'
PANEL=$(python3 -c "import json; d=json.load(open('$STACK/grafana/dashboards/slowshop-service.json')); print([p['id'] for p in d['panels'] if p['title'].startswith('Duration: percentiles')][0])")
shot 11_exemplar_dots_on_duration_panel.png "$(shop $((T0 - 10000)) $((T1)) "&viewPanel=panel-$PANEL")" 1920 1000 16000
TRACE=$(grep -o 'opened in Tempo: [0-9a-f]\{32\}' "$LOG" | tail -1 | awk '{print $4}')
shot 11_trace_behind_the_exemplar.png "$("$EXPLORE" tempo "$TRACE" $((T0 - 60000)) $((T1 + 60000)))" 1920 1000 16000

h "Assignment: prove where the time goes (solution run)"
T0=$(ms)
(sleep 50; "$SEC/assignments/solution/thread_dump.sh" >/tmp/k6c_thread_dump.txt 2>&1) &
run 8 "cd ../assignments && $K6ENV && k6 run --quiet -o opentelemetry --tag testid=mystery-1 mystery_load.js 2>&1 | $SUMMARY"
note "Thread dump taken 50 s into that run (\`./solution/thread_dump.sh\`):"
run 14 "cat /tmp/k6c_thread_dump.txt"
sleep 14; T1=$(ms)
run 60 "cd ../assignments && ACT_INSTANCE=$ACT_INSTANCE SLOWSHOP_INSTANCE=$SLOWSHOP_INSTANCE ./solution/evidence.sh mystery-1"
shot assignment_slowshop_service.png "$(shop $((T0 - 20000)) $((T1 + 10000)))" 1920 3900 18000
echo "done: $LOG"
