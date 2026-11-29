# Bottleneck hunting lab: every command, query and dashboard link shown on screen

Generated from the lesson scene files (lane 10). `${...}` are filled in at recording time:
`${TRACE}` = a trace id picked from the search result, `${FROM}`/`${TO}` = the time range of the run.

## N+1 queries

terminal:
```
k6 run -o opentelemetry --tag testid=s17-02-before --summary-export results/n_plus_one_before.json start/01_n_plus_one.js
```

terminal:
```
echo "exit code: $?"
```

Grafana dashboard:
```
http://localhost:3000/d/k6-test-run/?var-testid=s17-02-before&from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/database-postgres/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
bash evidence.sh n_plus_one
```

Grafana Explore, tempo:
```
{ resource.service.name = "slowshop" && kind = client } | count() > 90
```

Grafana Explore, tempo:
```
${TRACE}
```

Grafana Explore, loki:
```
{service_name="slowshop"} |= "FAULT"
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-02-after --summary-export results/n_plus_one_after.json start/01_n_plus_one.js
```

terminal:
```
python3 final/10_before_after.py n_plus_one
```

## The missing index

terminal:
```
k6 run -o opentelemetry --tag testid=s17-03-before --summary-export results/missing_index_before.json start/02_missing_index.js
```

Grafana dashboard:
```
http://localhost:3000/d/k6-test-run/?var-testid=s17-03-before&from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/host-containers/?from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/database-postgres/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
bash evidence.sh missing_index
```

Grafana Explore, tempo:
```
{ resource.service.name = "slowshop" && name =~ "GET /api/orders.*" && duration > 500ms }
```

Grafana Explore, tempo:
```
${TRACE}
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-03-after --summary-export results/missing_index_after.json start/02_missing_index.js
```

terminal:
```
python3 final/10_before_after.py missing_index
```

## Connection pool exhaustion

terminal:
```
k6 run -o opentelemetry --tag testid=s17-04-before --summary-export results/small_pool_before.json start/03_pool_exhaustion.js
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/database-postgres/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
k6 run --quiet -e DURATION=40s start/03_pool_exhaustion.js > /dev/null 2>&1 &
```

terminal:
```
bash evidence.sh small_pool
```

Grafana Explore, loki:
```
{service_name="slowshop"} |= "connection not available"
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-04-after --summary-export results/small_pool_after.json start/03_pool_exhaustion.js
```

terminal:
```
python3 final/10_before_after.py small_pool
```

## Thread pool saturation and queueing

terminal:
```
k6 run -o opentelemetry --tag testid=s17-05-before --summary-export results/thread_starve_before.json start/04_thread_pool_saturation.js
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
k6 run --quiet -e DURATION=40s start/04_thread_pool_saturation.js > /dev/null 2>&1 &
```

terminal:
```
bash evidence.sh thread_starve
```

Grafana Explore, pyroscope:
```
{service_name="slowshop"}
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-05-after --summary-export results/thread_starve_after.json start/04_thread_pool_saturation.js
```

terminal:
```
python3 final/10_before_after.py thread_starve
```

## Memory leak under soak; GC pauses

terminal:
```
k6 run -o opentelemetry --tag testid=s17-06-before --summary-export results/memory_leak_before.json start/05_memory_leak_soak.js
```

terminal:
```
echo "exit code: $?"
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-6m}&to=${TO:-now}
```

terminal:
```
bash evidence.sh memory_leak
```

Grafana Explore, pyroscope:
```
{service_name="slowshop"}
```

Grafana Explore, loki:
```
{service_name="slowshop"} |= "FAULT"
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-06-after --summary-export results/memory_leak_after.json start/05_memory_leak_soak.js
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-10m}&to=${TO:-now}
```

terminal:
```
python3 final/10_before_after.py memory_leak
```

## The slow downstream service; timeouts and retries

terminal:
```
k6 run -o opentelemetry --tag testid=s17-07-before --summary-export results/slow_supplier_before.json start/06_slow_downstream.js
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana Explore, tempo:
```
{ resource.service.name = "slowshop" && duration > 2s }
```

Grafana Explore, tempo:
```
${TRACE}
```

terminal:
```
bash evidence.sh slow_supplier
```

terminal:
```
k6 run -e RETRIES=1 start/06_slow_downstream.js
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-07-after --summary-export results/slow_supplier_after.json start/06_slow_downstream.js
```

terminal:
```
echo "exit code: $?"
```

terminal:
```
python3 final/10_before_after.py slow_supplier
```

## Cache stampede

terminal:
```
for i in $(seq 12); do curl -s -D - -o /dev/null 'localhost:8081/api/reports/top-products?days=30' | grep -i '^x-cache'; sleep 0.25; done
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-08-before --summary-export results/cache_stampede_before.json start/07_cache_stampede.js
```

Grafana dashboard:
```
http://localhost:3000/d/k6-test-run/?var-testid=s17-08-before&from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/redis/?from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/database-postgres/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
bash evidence.sh cache_stampede
```

Grafana Explore, loki:
```
{service_name="slowshop"} |= "FAULT"
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-08-after --summary-export results/cache_stampede_after.json start/07_cache_stampede.js
```

terminal:
```
python3 final/10_before_after.py cache_stampede
```

## Lock contention

terminal:
```
k6 run -o opentelemetry --tag testid=s17-09-before --summary-export results/lock_contention_before.json start/08_lock_contention.js
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
k6 run --quiet -e DURATION=40s start/08_lock_contention.js > /dev/null 2>&1 &
```

terminal:
```
bash evidence.sh lock_contention
```

Grafana Explore, pyroscope:
```
{service_name="slowshop"}
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-09-after --summary-export results/lock_contention_after.json start/08_lock_contention.js
```

terminal:
```
python3 final/10_before_after.py lock_contention
```

terminal:
```
curl -s -X POST http://localhost:8081/admin/reset; echo
```

## Rate limiting and 429s

terminal:
```
rm -f /tmp/r*.txt; seq 120 | xargs -P 30 -I{} curl -s -i -o /tmp/r{}.txt localhost:8081/api/products/1; grep -l ' 429' /tmp/r*.txt | head -1 | xargs grep -E 'HTTP/|Retry-After|rate limit'
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-10-before --summary-export results/rate_limit_before.json start/09_rate_limiting.js
```

Grafana dashboard:
```
http://localhost:3000/d/k6-test-run/?var-testid=s17-10-before&from=${FROM:-now-5m}&to=${TO:-now}
```

Grafana dashboard:
```
http://localhost:3000/d/slowshop-service/?from=${FROM:-now-5m}&to=${TO:-now}
```

terminal:
```
bash evidence.sh rate_limit
```

terminal:
```
k6 run -o opentelemetry --tag testid=s17-10-after --summary-export results/rate_limit_after.json start/09_rate_limiting.js
```

terminal:
```
python3 final/10_before_after.py rate_limit
```

## Before and after: writing up the win

terminal:
```
python3 start/10_before_after.py lock_contention
```

terminal:
```
python3 start/10_before_after.py --all --write && echo written: results/WRITEUP.md
```
