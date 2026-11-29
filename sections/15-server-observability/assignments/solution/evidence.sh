#!/usr/bin/env bash
# Section 15 assignment, solution  Collects the evidence for the five parts of the answer.
#   ./solution/evidence.sh mystery-1
# ACT_INSTANCE picks the SlowShop copy for the Micrometer panels (default: slowshop).
set -uo pipefail
TESTID="${1:-mystery-1}"
ACT="job=\"slowshop-actuator\", instance=\"${ACT_INSTANCE:-slowshop}\""
PROM="${PROM_URL:-http://localhost:9090}"; TEMPO="${TEMPO_URL:-http://localhost:3200}"
INST="${SLOWSHOP_INSTANCE:+, instance=\"$SLOWSHOP_INSTANCE\"}"   # OTel instance id, only needed when two copies run
W="[6m:10s]"   # look back over the run, one point every 10 s
val() { curl -s -G "$PROM/api/v1/query" --data-urlencode "query=$1" | python3 -c "
import json,sys
r = json.load(sys.stdin)['data']['result']
for x in sorted(r, key=lambda x: -float(x['value'][1]) if x['value'][1] != 'NaN' else 0)[:${2:-4}]:
    label = ' '.join(f'{k}={v}' for k, v in x['metric'].items())
    print(f'   {float(x[\"value\"][1]):10.2f}  {label}')
if not r: print('   no data')"; }

echo "== 1. SYMPTOM, client side: p95 by request name, worst 30 s and best 30 s of the run (ms)"
echo "   worst:"; val "max_over_time(histogram_quantile(0.95, sum by (name) (rate(k6_http_req_duration_milliseconds{testid=\"$TESTID\"}[30s])))$W)" 6
echo "   best:";  val "min_over_time(histogram_quantile(0.95, sum by (name) (rate(k6_http_req_duration_milliseconds{testid=\"$TESTID\"}[30s])))$W)" 6

echo "== 2. AGREEMENT, server side: average duration by route, worst 30 s (ms)"
val "1000 * max_over_time((sum by (http_route) (rate(http_server_request_duration_seconds_sum{service_name=\"slowshop\", http_route=~\"/api/.*\"$INST}[30s])) / sum by (http_route) (rate(http_server_request_duration_seconds_count{service_name=\"slowshop\", http_route=~\"/api/.*\"$INST}[30s])))$W)" 5

echo "== 3. RESOURCES (USE), peak during the run"
echo "   JVM process CPU (0..1):";            val "max_over_time(process_cpu_usage{$ACT}$W)" 1
echo "   heap used / max:";                   val "max_over_time((sum(jvm_memory_used_bytes{$ACT, area=\"heap\"}) / sum(jvm_memory_max_bytes{$ACT, area=\"heap\"}))$W)" 1
echo "   GC pause seconds per second:";       val "max_over_time(sum(rate(jvm_gc_pause_seconds_sum{$ACT}[30s]))$W)" 1
echo "   DB pool: active / max, pending:";    val "max_over_time((sum(hikaricp_connections_active{$ACT}) / sum(hikaricp_connections_max{$ACT}))$W)" 1; val "max_over_time(sum(hikaricp_connections_pending{$ACT})$W)" 1
echo "   Tomcat busy threads (max 200):";     val "max_over_time(sum(tomcat_threads_busy_threads{$ACT})$W)" 1
echo "   JVM threads by state (peak):";       val "max_over_time(jvm_threads_states_threads{$ACT}$W)" 6
echo "   Postgres active connections:";       val "max_over_time(sum(pg_stat_activity_count{datname=\"slowshop\", state=\"active\"})$W)" 1

echo "== 4. ONE REQUEST: a slow trace of this run"
ROUTE=$(curl -s -G "$PROM/api/v1/query" --data-urlencode "query=topk(1, max_over_time(histogram_quantile(0.95, sum by (name) (rate(k6_http_req_duration_milliseconds{testid=\"$TESTID\"}[30s])))$W))" | python3 -c "import json,sys; r=json.load(sys.stdin)['data']['result']; print(r[0]['metric']['name'].split(' ', 1)[1] if r else '')")
Q="{ resource.service.name = \"slowshop\" && span.testid = \"$TESTID\" && span.http.route = \"$ROUTE\" && duration > 80ms }"
echo "   $Q"
TRACE=$(curl -s -G "$TEMPO/api/search" --data-urlencode "q=$Q" --data-urlencode "limit=20" | python3 -c "
import json,sys
t = sorted(json.load(sys.stdin).get('traces', []), key=lambda x: -x.get('durationMs', 0))
print(t[0]['traceID'].zfill(32) if t else '')")
[ -z "$TRACE" ] && { echo "   no trace found"; exit 0; }
echo "   trace $TRACE"
curl -s "$TEMPO/api/traces/$TRACE" | python3 -c "
import json,sys
spans = []
for b in json.load(sys.stdin).get('batches', []):
    svc = [a['value']['stringValue'] for a in b['resource']['attributes'] if a['key'] == 'service.name'][0]
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            spans.append((int(s['startTimeUnixNano']), svc, s['name'], (int(s['endTimeUnixNano']) - int(s['startTimeUnixNano'])) / 1e6, s.get('kind', '')))
t0 = min(s[0] for s in spans)
for start, svc, name, ms, kind in sorted(spans):
    print(f'     +{(start - t0) / 1e6:7.1f} ms  {svc:9} {name[:44]:44} {ms:8.1f} ms')
server = max(s[3] for s in spans)
children = sum(s[3] for s in spans if s[3] != server)
print(f'   server span {server:.1f} ms, all child spans together {children:.1f} ms, NOT in any child span: {server - children:.1f} ms')"
