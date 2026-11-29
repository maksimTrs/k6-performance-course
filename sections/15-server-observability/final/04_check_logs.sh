#!/usr/bin/env bash
# Helper: Runs the LogQL queries of 04_logs_queries.md for one test id.
#   ./04_check_logs.sh logs-demo-1
set -uo pipefail
TESTID="${1:-logs-demo-1}"
LOKI="${LOKI_URL:-http://localhost:3100}"
SINCE=$(( ($(date +%s) - 1800) ))000000000

lines() { # query, title
  echo "== $2"
  echo "   $1"
  curl -s -G "$LOKI/loki/api/v1/query_range" --data-urlencode "query=$1" --data-urlencode "start=$SINCE" --data-urlencode "limit=1000" |
    python3 -c "
import json,sys
r = json.load(sys.stdin)['data']['result']
vals = [(v[0], v[1], s['stream']) for s in r for v in s['values']]
print(f'   -> {len(vals)} lines')
for ts, line, st in sorted(vals)[:3]:
    extra = ' '.join(f'{k}={st[k]}' for k in ('detected_level', 'scenario', 'trace_id') if k in st)
    print('     ', line[:110].replace(chr(10), ' '), '|', extra)"
}

lines "{service_name=\"slowshop\"} | testid=\"$TESTID\"" "1. server lines of this run"
lines "{service_name=\"slowshop\"} | testid=\"$TESTID\" | detected_level=\"error\"" "2. server errors of this run"
echo "== 3. server errors per scenario"
curl -s -G "$LOKI/loki/api/v1/query" --data-urlencode "query=sum by (scenario) (count_over_time({service_name=\"slowshop\"} | testid=\"$TESTID\" | detected_level=\"error\" [30m]))" |
  python3 -c "import json,sys; [print('     ', r['metric'], r['value'][1]) for r in json.load(sys.stdin)['data']['result']]"
lines "{app=\"k6\", testid=\"$TESTID\"}" "4. k6's own lines"
lines "{app=\"k6\", testid=\"$TESTID\"} |= \"request failed\"" "5. failed requests reported by k6"

TRACE=$(curl -s -G "$LOKI/loki/api/v1/query_range" --data-urlencode "query={app=\"k6\", testid=\"$TESTID\"} |= \"request failed\"" --data-urlencode "start=$SINCE" --data-urlencode "limit=1" |
  python3 -c "import json,sys,re; r=json.load(sys.stdin)['data']['result']; m=re.search(r'trace_id=([0-9a-f]{32})', r[0]['values'][0][1]) if r else None; print(m.group(1) if m else '')")
if [ -n "$TRACE" ]; then
  lines "{service_name=\"slowshop\"} | trace_id=\"$TRACE\"" "6. the server's line for the same request (trace $TRACE)"
fi
