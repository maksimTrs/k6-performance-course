#!/usr/bin/env bash
# Helper: The seven steps of 07_walkthrough.md through the APIs.
#   ./07_follow_the_spike.sh spike-demo-1
set -uo pipefail
TESTID="${1:-spike-demo-1}"
PROM="${PROM_URL:-http://localhost:9090}"; TEMPO="${TEMPO_URL:-http://localhost:3200}"; LOKI="${LOKI_URL:-http://localhost:3100}"
INSTANCE_FILTER="${SLOWSHOP_INSTANCE:+, instance=\"$SLOWSHOP_INSTANCE\"}"
pq() { curl -s -G "$PROM/api/v1/query" --data-urlencode "query=$1"; }
top() { python3 -c "
import json,sys
r = json.load(sys.stdin)['data']['result']
for x in sorted(r, key=lambda x: -float(x['value'][1]) if x['value'][1] != 'NaN' else 0)[:4]:
    label = ' '.join(f'{k}={v}' for k, v in x['metric'].items()) or '(all)'
    print(f'     {float(x[\"value\"][1]):10.1f} $1  {label}')
if not r: print('     no data')"; }

echo "== 1. client side: worst p99 and p50 over the run (ms)"
pq "max_over_time(histogram_quantile(0.99, sum(rate(k6_http_req_duration_milliseconds{testid=\"$TESTID\"}[30s])))[15m:10s])" | top "ms p99"
pq "max_over_time(histogram_quantile(0.50, sum(rate(k6_http_req_duration_milliseconds{testid=\"$TESTID\"}[30s])))[15m:10s])" | top "ms p50"

echo "== 2. which request: worst p95 by name (ms)"
pq "max_over_time(histogram_quantile(0.95, sum by (name) (rate(k6_http_req_duration_milliseconds{testid=\"$TESTID\"}[30s])))[15m:10s])" | top "ms"

echo "== 3. server side: worst p95 by route (s -> shown as ms)"
pq "1000 * max_over_time(histogram_quantile(0.95, sum by (le, http_route) (rate(http_server_request_duration_seconds_bucket{service_name=\"slowshop\", http_route=~\"/api.*\"$INSTANCE_FILTER}[30s])))[15m:10s])" | top "ms"

echo "== 4. USE: what was the outgoing call doing (worst p95, ms)"
pq "1000 * max_over_time(histogram_quantile(0.95, sum by (le, server_address) (rate(http_client_request_duration_seconds_bucket{service_name=\"slowshop\"$INSTANCE_FILTER}[30s])))[15m:10s])" | top "ms"

echo "== 5. exemplars on the server histogram for that route (trace ids of real slow requests)"
NOW=$(date +%s)
curl -s -G "$PROM/api/v1/query_exemplars" --data-urlencode "query=http_server_request_duration_seconds_bucket{service_name=\"slowshop\", http_route=\"/api/products/{id}/recommendations\"$INSTANCE_FILTER}" --data-urlencode "start=$((NOW - 900))" --data-urlencode "end=$NOW" |
  python3 -c "
import json,sys
ex = [e for s in json.load(sys.stdin)['data'] for e in s['exemplars']]
ex.sort(key=lambda e: -float(e['value']))
print(f'     {len(ex)} exemplars; slowest:')
for e in ex[:3]: print(f'     {float(e[\"value\"]) * 1000:10.1f} ms  trace_id={e[\"labels\"].get(\"trace_id\")}')"

echo "== 5b. the same by TraceQL"
Q="{ resource.service.name = \"slowshop\" && span.testid = \"$TESTID\" && span.http.route = \"/api/products/{id}/recommendations\" && duration > 1s }"
echo "     $Q"
TRACE=$(curl -s -G "$TEMPO/api/search" --data-urlencode "q=$Q" --data-urlencode "limit=20" | python3 -c "
import json,sys
t = sorted(json.load(sys.stdin).get('traces', []), key=lambda x: -x.get('durationMs', 0))
print(t[0]['traceID'].zfill(32) if t else '')")
echo "     slowest trace: ${TRACE:-none found}"

if [ -n "$TRACE" ]; then
  echo "== 6. the trace, span by span"
  curl -s "$TEMPO/api/traces/$TRACE" | python3 -c "
import json,sys
spans = []
for b in json.load(sys.stdin).get('batches', []):
    svc = [a['value']['stringValue'] for a in b['resource']['attributes'] if a['key'] == 'service.name'][0]
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            spans.append((int(s['startTimeUnixNano']), svc, s['name'], (int(s['endTimeUnixNano']) - int(s['startTimeUnixNano'])) / 1e6))
t0 = min(s[0] for s in spans)
total = max(s[3] for s in spans)
for start, svc, name, ms in sorted(spans):
    bar = '#' * max(1, int(30 * ms / total))
    print(f'     +{(start - t0) / 1e6:8.1f} ms  {svc:9} {name[:40]:40} {ms:9.1f} ms  {bar}')"
fi

echo "== 7. the server's warnings and errors of this run"
curl -s -G "$LOKI/loki/api/v1/query_range" --data-urlencode "query={service_name=\"slowshop\"} | testid=\"$TESTID\" | detected_level=~\"warn|error\"" --data-urlencode "start=$(( NOW - 1800 ))000000000" --data-urlencode "limit=20" |
  python3 -c "
import json,sys,datetime
vals = sorted((v[0], v[1]) for s in json.load(sys.stdin)['data']['result'] for v in s['values'])
for ts, line in vals[:6]: print('    ', datetime.datetime.fromtimestamp(int(ts) / 1e9, datetime.timezone.utc).strftime('%H:%M:%S'), line[:100])
if not vals: print('     none')"
