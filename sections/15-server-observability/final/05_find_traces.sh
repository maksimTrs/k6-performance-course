#!/usr/bin/env bash
# Helper: Runs the TraceQL queries of 05_traceql.md through Tempo's API.
#   ./05_find_traces.sh trace-demo-1 [trace_id]
set -uo pipefail
TESTID="${1:-trace-demo-1}"
TRACE_ID="${2:-}"
TEMPO="${TEMPO_URL:-http://localhost:3200}"

search() { # title, traceql
  echo "== $1"
  echo "   $2"
  curl -s -G "$TEMPO/api/search" --data-urlencode "q=$2" --data-urlencode "limit=20" |
    python3 -c "
import json,sys
t = json.load(sys.stdin).get('traces', [])
print(f'   -> {len(t)} traces (limit 20)')
for x in sorted(t, key=lambda x: -x.get('durationMs', 0))[:3]:
    print('     ', x['traceID'].zfill(32), str(x.get('durationMs', 0)).rjust(6), 'ms ', x.get('rootServiceName', '?'), x.get('rootTraceName', '?'))"
}

if [ -n "$TRACE_ID" ]; then
  echo "== 1. one exact request: $TRACE_ID"
  curl -s "$TEMPO/api/traces/$TRACE_ID" | python3 -c "
import json,sys
d = json.load(sys.stdin)
spans = []
for b in d.get('batches', []):
    svc = [a['value']['stringValue'] for a in b['resource']['attributes'] if a['key'] == 'service.name'][0]
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            spans.append((int(s['startTimeUnixNano']), svc, s['name'], (int(s['endTimeUnixNano']) - int(s['startTimeUnixNano'])) / 1e6))
t0 = min(s[0] for s in spans) if spans else 0
for start, svc, name, ms in sorted(spans):
    print(f'      +{(start - t0) / 1e6:8.2f} ms  {svc:9} {name[:50]:50} {ms:9.2f} ms')
if not spans: print('      not found')"
fi
S="resource.service.name = \"slowshop\" && span.testid = \"$TESTID\""
search "2. every trace of this run" "{ $S }"
search "3. only the slow ones" "{ $S && kind = server && duration > 100ms }"
search "4. slow requests of one endpoint" "{ $S && span.http.route = \"/api/products/{id}/recommendations\" && duration > 10ms }"
search "5. failed on the server" "{ $S && span.http.response.status_code >= 500 }"
search "6. time lost in the supplier" "{ $S } && { resource.service.name = \"supplier\" && duration > 5ms }"
search "7. a slow SQL statement" "{ span.testid = \"$TESTID\" && span.db.system.name = \"postgresql\" && duration > 20ms }"
