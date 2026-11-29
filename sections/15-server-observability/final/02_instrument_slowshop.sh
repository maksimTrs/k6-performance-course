#!/usr/bin/env bash
# Run file: Start SlowShop with the agents, then prove all four signals arrive
# Run:  ./02_instrument_slowshop.sh            restart SlowShop with 02_otel_agent.env, then verify
#       ./02_instrument_slowshop.sh verify     only verify (SlowShop already runs instrumented)
# BASE_URL picks the instance to verify (default http://localhost:8081).

# --- keep
# Setup that is not typed on camera.
set -uo pipefail
cd "$(dirname "$0")"
BASE_URL="${BASE_URL:-http://localhost:8081}"
REPO="$(cd ../../.. && pwd)"
EXT=agents/pyroscope-otel-javaagent-extension.jar
EXT_URL=https://github.com/grafana/otel-profiling-java/releases/download/v2.1.4/pyroscope-otel-javaagent-extension.jar
json() { python3 -c "import json,sys; d=json.load(sys.stdin); $1"; }

if [ "${1:-}" != "verify" ]; then
  # ---
  # One-time download: the extension that links profiles to spans.
  # The two agents themselves are already inside the SlowShop image.
  mkdir -p agents
  [ -f "$EXT" ] || curl -sL -o "$EXT" "$EXT_URL"
  ls -l "$EXT"

  # ---
  # Recreate only the "app" container with our override on top of
  # SlowShop's own compose file. The database and Redis keep running and
  # keep their data. Then wait until the app answers.
  docker compose -p slowshop -f "$REPO/apps/slowshop/docker-compose.yml" -f 02_slowshop.override.yaml up -d app
  until curl -sf "$BASE_URL/health" >/dev/null; do sleep 2; done
  # ---
  # The start-up log shows both agents loading before Spring starts.
  docker compose -p slowshop logs app 2>&1 | grep -E "agent ON|opentelemetry-javaagent - version|Profiling started" | tail -4
fi

# ---
# Make one request we can find again: we choose the trace id ourselves
# and send it in the traceparent header, plus a test id as baggage.
TRACE_ID="$(openssl rand -hex 16)"
TESTID="agent-check-$(date +%H%M%S)"
curl -s -o /dev/null -w "request: HTTP %{http_code} in %{time_total}s\n" \
  -H "traceparent: 00-$TRACE_ID-$(openssl rand -hex 8)-01" \
  -H "baggage: testid=$TESTID,scenario=manual" \
  "$BASE_URL/api/products/42/recommendations"
# A log line too: SlowShop logs a warning when a fault is switched, so
# switch a harmless one on and straight off again.
for STATE in true false; do
  curl -s -o /dev/null -X PUT -H "Content-Type: application/json" -H "baggage: testid=$TESTID" -d "{\"enabled\":$STATE}" "$BASE_URL/admin/faults/cache_stampede"
done
echo "trace id $TRACE_ID   testid $TESTID   (waiting 15 s for the data to be shipped)"
sleep 15

# ---
# Signal 1, traces. Ask Tempo for our trace id and print every span:
# the HTTP request, the SQL statements, the call to the supplier service.
# We wrote none of these spans; the agent did. Note testid on each one.
echo; echo "== 1. TRACE in Tempo"
curl -s "localhost:3200/api/traces/$TRACE_ID" | json "
for b in d.get('batches', []):
    svc = [a['value']['stringValue'] for a in b['resource']['attributes'] if a['key'] == 'service.name'][0]
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            at = {a['key']: list(a['value'].values())[0] for a in s.get('attributes', [])}
            ms = (int(s['endTimeUnixNano']) - int(s['startTimeUnixNano'])) / 1e6
            print(f'  {svc:9} {s[\"name\"][:44]:44} {ms:8.2f} ms  testid={at.get(\"testid\", \"-\")}')"

# ---
# Signal 2, metrics. The agent measures every HTTP request the server
# handles and the JVM itself.
echo; echo "== 2. METRICS in Prometheus (from the agent, job k6-course/slowshop)"
curl -s -G localhost:9090/api/v1/query --data-urlencode 'query=sum by (http_route) (http_server_request_duration_seconds_count{service_name="slowshop", http_route=~"/api/products.*"})' |
  json "[print('  ', r['metric'].get('http_route'), '=', r['value'][1], 'requests') for r in d['data']['result']]"
curl -s -G localhost:9090/api/v1/query --data-urlencode 'query=count({service_name="slowshop", __name__=~"jvm_.*"})' |
  json "print('   JVM series:', d['data']['result'][0]['value'][1] if d['data']['result'] else 0)"

# ---
# Signal 3, logs. The log line carries the trace id and our test id as
# fields, although the application only called log.warn("FAULT ...").
echo; echo "== 3. LOGS in Loki, filtered by the test id"
curl -s -G localhost:3100/loki/api/v1/query_range --data-urlencode "query={service_name=\"slowshop\"} | testid=\"$TESTID\"" --data-urlencode "limit=5" |
  json "
for s in d['data']['result']:
    print('  ', s['values'][0][1], '| level=' + s['stream'].get('detected_level', '?'), 'trace_id=' + s['stream'].get('trace_id', '?'), 'testid=' + s['stream'].get('testid', '?'))
if not d['data']['result']: print('   none')"

# ---
# Signal 4, profiles. Ask Pyroscope which applications it has, and which
# kinds of profile for slowshop: cpu, memory allocations, locks.
echo; echo "== 4. PROFILES in Pyroscope"
NOW=$(($(date +%s) * 1000))
curl -s -X POST localhost:4040/querier.v1.QuerierService/LabelValues -H "Content-Type: application/json" -d "{\"name\":\"service_name\", \"start\": $((NOW - 3600000)), \"end\": $NOW}" | json "print('   services:', d.get('names'))"
curl -s -X POST localhost:4040/querier.v1.QuerierService/ProfileTypes -H "Content-Type: application/json" -d "{\"start\": $((NOW - 3600000)), \"end\": $NOW}" |
  json "[print('  ', p['ID']) for p in d.get('profileTypes', [])]"
