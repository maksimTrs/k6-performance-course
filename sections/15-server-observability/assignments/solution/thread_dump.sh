#!/usr/bin/env bash
# Section 15 assignment, solution  What are the request threads doing RIGHT NOW?
#   ./solution/thread_dump.sh          (run it between second 35 and 65 of mystery_load.js)
# Spring's actuator returns every thread with its stack. We count the HTTP
# worker threads by the first com.slowshop frame they are standing in.
set -uo pipefail
BASE_URL="${BASE_URL:-http://localhost:8081}"
curl -s -H "Accept: application/json" "$BASE_URL/actuator/threaddump" | python3 -c "
import json,sys,collections
threads = json.load(sys.stdin)['threads']
where = collections.Counter()
for t in threads:
    if not t['threadName'].startswith('http-nio'): continue
    ours = [f for f in t['stackTrace'] if f['className'].startswith('com.slowshop')]
    if ours:
        f = ours[0]
        top = t['stackTrace'][0]
        where[(t['threadState'], f['className'].split('.')[-1] + '.' + f['methodName'] + ':' + str(f['lineNumber']), top['className'].split('.')[-1] + '.' + top['methodName'])] += 1
print('HTTP worker threads inside SlowShop code, by state / our frame / what they are doing:')
for (state, frame, top), n in where.most_common(8): print(f'  {n:3}  {state:14} {frame:42} top of stack: {top}')
if not where: print('  none: no request is inside application code at this instant')
pools = collections.Counter(''.join(c for c in t['threadName'] if not c.isdigit()).rstrip('-') for t in threads)
print('threads by pool name:', dict(pools.most_common(8)))"
