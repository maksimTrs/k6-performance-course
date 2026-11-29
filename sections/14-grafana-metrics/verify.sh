#!/usr/bin/env bash
# Runs every lesson of Section 14 once, writes RUNLOG.md (real commands, real output tails)
# and saves the Grafana screenshots to screens/. About 9 minutes.
#   ./verify.sh
# Needs: the stack up (stack/observability), QuickPizza on 3333, k6 v2.4, Chrome.
set -uo pipefail
cd "$(dirname "$0")"
SEC="$(pwd)"; STACK="$SEC/../../stack/observability"; SHOT="$STACK/tools/screenshot.sh"; EXPLORE="$STACK/tools/explore_url.py"
LOG="$SEC/RUNLOG.md"; mkdir -p "$SEC/screens"
ms() { echo $(($(date +%s) * 1000)); }

h() { printf '\n## %s\n\n' "$1" >>"$LOG"; echo ">>> $1"; }
note() { printf '%s\n\n' "$1" >>"$LOG"; }
# run <lines to keep> <command line>: record the command and the tail of its output.
run() {
  local keep="$1"; shift
  { echo '```console'; echo "\$ $*"; (cd "$SEC/final" && eval "$*") 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | tail -n "$keep" | cut -c1-190; echo '```'; echo; } >>"$LOG"
}
shot() { # file, path, [w h]
  local out; out="$("$SHOT" "$SEC/screens/$1" "$2" "${3:-1920}" "${4:-1300}" 14000 2>&1)"
  printf 'Screenshot `screens/%s` (%s bytes)\n\n' "$1" "${out%% *}" >>"$LOG"
}
dash() { echo "/d/$1/x?var-testid=$2&from=$3&to=$4${5:-}"; }

cat >"$LOG" <<EOF
# Section 14 run log

Produced by \`verify.sh\` on the build box on $(date -u +"%Y-%m-%d %H:%M UTC"). Every block is a real command and
the real tail of its output. $(k6 version | head -1).
Stack: $(curl -s localhost:3000/api/health | python3 -c "import json,sys; print('Grafana', json.load(sys.stdin)['version'])"), $(curl -s localhost:9090/api/v1/status/buildinfo | python3 -c "import json,sys; print('Prometheus', json.load(sys.stdin)['data']['version'])").
EOF

h "14.2 The stack in one compose file"
run 14 'docker compose -p obs ps --format "table {{.Service}}\t{{.Status}}"'
run 3 'curl -s localhost:3000/api/health | tr -d "\n "; echo'
run 6 'for u in localhost:9090/-/ready localhost:3100/ready localhost:3200/ready localhost:4040/ready localhost:12345/-/ready; do echo "$u -> $(curl -s $u | head -c 60)"; done'
run 20 "curl -s localhost:9090/api/v1/targets | python3 -c \"import json,sys; [print(t['labels']['job'].ljust(20), t['health']) for t in json.load(sys.stdin)['data']['activeTargets']]\""
run 6 "curl -s localhost:3000/api/datasources | python3 -c \"import json,sys; [print(d['name'].ljust(12), d['type']) for d in json.load(sys.stdin)]\""
run 8 "curl -s 'localhost:3000/api/search?type=dash-db' | python3 -c \"import json,sys; [print(d['title']) for d in json.load(sys.stdin)]\""
shot 02_dashboards_folder.png "/dashboards?query=" 1600 900
shot 02_alloy_pipeline.png "http://localhost:12345/graph" 1600 1000
shot 02_prometheus_targets.png "http://localhost:9090/targets" 1600 1400

h "14.3 k6 metrics over OpenTelemetry to Prometheus"
T0=$(ms)
run 34 'K6_OTEL_GRPC_EXPORTER_ENDPOINT=localhost:4317 K6_OTEL_GRPC_EXPORTER_INSECURE=true K6_OTEL_METRIC_PREFIX=k6_ K6_OTEL_EXPORT_INTERVAL=5s k6 run -o opentelemetry --tag testid=otel-first-run 03_otel_output.js'
sleep 8; T1=$(ms)
run 70 './03_what_arrived.sh otel-first-run'
shot 03_explore_k6_http_reqs.png "$("$EXPLORE" prometheus 'sum by (name) (rate(k6_http_reqs_total{testid="otel-first-run"}[30s]))' $((T0 - 30000)) $((T1 + 30000)))" 1920 1100
shot 03_k6_dashboard_first_run.png "$(dash k6-test-run otel-first-run $((T0 - 20000)) $((T1 + 20000)))"

h "14.4 InfluxDB and Prometheus remote write: deprecated, and how to migrate"
run 30 './04_deprecated_outputs.sh'

h "14.5 Native histograms for accurate percentiles"
T0=$(ms)
run 40 './05_compare_percentiles.sh'
T1=$(ms)
IDS=$(grep "testids for Grafana" "$LOG" | tail -1 | sed 's/.*Grafana: //')
CLASSIC=$(echo "$IDS" | awk '{print $1}'); NATIVE=$(echo "$IDS" | awk '{print $3}')
note "Viewer sees: the same 121 ms test reported as about 242 ms from classic buckets and about 122 ms from a native histogram."
shot 05_classic_buckets_run.png "$(dash k6-test-run "$CLASSIC" $((T0 - 20000)) $((T1 + 20000)))" 1920 2100
shot 05_native_histogram_run.png "$(dash k6-test-run "$NATIVE" $((T0 - 20000)) $((T1 + 20000)))" 1920 2100

h "14.6 Building the k6 dashboard"
T0=$(ms)
run 26 'source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=dash-demo 06_dashboard_load.js'
sleep 8; T1=$(ms)
run 14 'python3 06_check_queries.py dash-demo'
run 12 "python3 ../../../stack/observability/tools/check_dashboards.py --testid dash-demo | sed -n '/k6 test run/,/Load generator/p'"
shot 06_k6_test_run_dashboard.png "$(dash k6-test-run dash-demo $((T0 - 20000)) $((T1 + 20000)))" 1920 3300

h "14.7 Annotations: marking test start and end"
T0=$(ms)
run 8 'source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=annot-demo -e TESTID=annot-demo 07_annotations.js 2>&1 | grep -E "annotation|http_reqs|level="'
run 4 "curl -s 'localhost:3000/api/annotations?tags=testid:annot-demo&limit=1' | cut -c1-320; echo"
run 4 'source ../../../stack/observability/k6-otel.env && ./07_annotate.sh annot-shell k6 run --quiet -o opentelemetry 04_small_load.js 2>&1 | tail -2'
sleep 8; T1=$(ms)
shot 07_annotation_band_k6_dashboard.png "$(dash k6-test-run annot-demo $((T0 - 30000)) $((T1 + 30000)))" 1920 1000
shot 07_annotation_band_host_dashboard.png "/d/host-containers/x?from=$((T0 - 30000))&to=$((T1 + 30000))" 1920 1000

h "14.8 Tagging every run with a test id"
T0=$(ms)
run 22 './08_run_with_testid.sh 2>&1 | grep -v "^$" | grep -E "TESTID|testid=|http_req_duration\.|http_reqs|runs Prometheus|^   |Open|http://"'
T1=$(ms)
TID=$(grep -o 'TESTID=testid-[0-9a-z-]*' "$LOG" | tail -1 | cut -d= -f2)
run 3 "curl -s -G localhost:9090/api/v1/series --data-urlencode 'match[]=k6_vus{testid=\"$TID\"}' | cut -c1-260; echo"
shot 08_dashboard_filtered_by_testid.png "$(dash k6-test-run "$TID" $((T0 - 20000)) $((T1 + 20000)))" 1920 1000

h "14.9 Watching the load generator itself"
T0=$(ms)
run 12 'source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=loadgen-light -e WORK=0 09_loadgen_health.js 2>&1 | grep -E "dropped|script_time|http_reqs|iterations\.|http_req_duration\.|✓|✗|level="'
note "Heavy run (8 VUs on CPU for 40 s, run once on purpose: the lesson is about the generator being the bottleneck):"
run 12 'source ../../../stack/observability/k6-otel.env && k6 run --quiet -o opentelemetry --tag testid=loadgen-heavy -e WORK=20000 09_loadgen_health.js 2>&1 | grep -E "dropped|script_time|http_reqs|iterations\.|http_req_duration\.|✓|✗|level="'
sleep 12; T1=$(ms)
run 6 "curl -s -G localhost:9090/api/v1/query --data-urlencode 'query=max_over_time(sum(rate(namedprocess_namegroup_cpu_seconds_total{groupname=\"k6\"}[30s]))[3m:10s])' | python3 -c \"import json,sys; print('peak k6 CPU cores in the last 3 min:', json.load(sys.stdin)['data']['result'][0]['value'][1])\""
shot 09_load_generator_health.png "/d/load-generator-health/x?var-testid=loadgen-light&var-testid=loadgen-heavy&from=$((T0 - 20000))&to=$((T1 + 10000))" 1920 2500

h "All dashboards: every query"
run 30 'python3 ../../../stack/observability/tools/check_dashboards.py --testid dash-demo --range 30m'
echo "done: $LOG"
