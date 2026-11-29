#!/usr/bin/env bash
# Helper: The exemplars Prometheus holds for SlowShop, and one opened in Tempo.
#   ./11_show_exemplars.sh [route]
set -uo pipefail
DEFAULT_ROUTE="/api/products/{id}/recommendations"
ROUTE="${1:-$DEFAULT_ROUTE}"
PROM="${PROM_URL:-http://localhost:9090}"; TEMPO="${TEMPO_URL:-http://localhost:3200}"
NOW=$(date +%s)

echo "== exemplars on http_server_request_duration_seconds_bucket, route $ROUTE, last 10 minutes"
TRACE=$(curl -s -G "$PROM/api/v1/query_exemplars" \
  --data-urlencode "query=http_server_request_duration_seconds_bucket{service_name=\"slowshop\", http_route=\"$ROUTE\"}" \
  --data-urlencode "start=$((NOW - 600))" --data-urlencode "end=$NOW" |
  python3 -c "
import json,sys,datetime
rows = [(float(e['value']), e['timestamp'], e['labels'], s['seriesLabels'].get('le')) for s in json.load(sys.stdin)['data'] for e in s['exemplars']]
rows.sort(key=lambda r: -r[0])
print(f'   {len(rows)} exemplars. Slowest five:', file=sys.stderr)
for v, ts, labels, le in rows[:5]:
    t = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime('%H:%M:%S')
    print(f'   {t}  {v * 1000:8.1f} ms  bucket le={le:<6} trace_id={labels.get(\"trace_id\")} span_id={labels.get(\"span_id\")}', file=sys.stderr)
print(rows[0][2].get('trace_id', '') if rows else '')")

[ -z "$TRACE" ] && { echo "   none: run 11_exemplars.js first"; exit 1; }
echo; echo "== the slowest one, opened in Tempo: $TRACE"
curl -s "$TEMPO/api/traces/$TRACE" | python3 -c "
import json,sys
spans = []
for b in json.load(sys.stdin).get('batches', []):
    svc = [a['value']['stringValue'] for a in b['resource']['attributes'] if a['key'] == 'service.name'][0]
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            at = {a['key']: list(a['value'].values())[0] for a in s.get('attributes', [])}
            spans.append((int(s['startTimeUnixNano']), svc, s['name'], (int(s['endTimeUnixNano']) - int(s['startTimeUnixNano'])) / 1e6, at.get('testid', '-')))
if not spans: print('   trace not in Tempo (yet)')
for start, svc, name, ms, testid in sorted(spans):
    print(f'   {svc:9} {name[:44]:44} {ms:9.1f} ms   testid={testid}')"
echo; echo "Grafana link: http://localhost:3000/explore?left=%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22query%22:%22$TRACE%22,%22queryType%22:%22traceql%22%7D%5D%7D"
