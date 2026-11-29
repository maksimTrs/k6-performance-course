# RED and USE methods (theory, with the queries behind each letter)

Two checklists that stop you from staring at 200 graphs. Slides carry the lecture; this page is the
reading file and maps every letter to a panel that exists on the course dashboards.
Every query was run against the stack.

## RED: for every SERVICE (what the user feels)

| Letter | Question | SlowShop query (dashboard "SlowShop service", first row) |
|---|---|---|
| **R**ate | How many requests per second? | `sum(rate(http_server_request_duration_seconds_count{service_name="slowshop"}[1m]))` |
| **E**rrors | How many of them fail? | `sum(rate(http_server_request_duration_seconds_count{service_name="slowshop", http_response_status_code=~"5.."}[1m]))` |
| **D**uration | How long do they take? | `histogram_quantile(0.95, sum by (le) (rate(http_server_request_duration_seconds_bucket{service_name="slowshop"}[1m])))` |

k6 gives you the same three from the client side: `k6_http_reqs_total`, `k6_http_req_failed_total`,
`k6_http_req_duration_milliseconds`. When client RED and server RED disagree, the difference is the
network, a proxy, or the load generator itself.

## USE: for every RESOURCE (why the service feels that way)

Utilisation = how busy. Saturation = how much work is waiting. Errors = failures of the resource itself.

| Resource | Utilisation | Saturation (the queue) | Errors | Dashboard |
|---|---|---|---|---|
| CPU (host) | `1 - avg(rate(node_cpu_seconds_total{mode="idle"}[1m]))` | `node_load1 / scalar(count(node_cpu_seconds_total{mode="idle"}))` above 1 | none | Host and containers |
| CPU (container) | `sum by (name) (rate(container_cpu_usage_seconds_total[1m]))` | `rate(container_cpu_cfs_throttled_seconds_total[1m])` | none | Host and containers |
| Memory (JVM heap) | `sum(jvm_memory_used_bytes{area="heap"}) / sum(jvm_memory_max_bytes{area="heap"})` | `rate(jvm_gc_pause_seconds_sum[1m])` (time lost to GC) | OutOfMemoryError in logs | SlowShop service |
| HTTP worker threads | `tomcat_threads_busy_threads / tomcat_threads_config_max_threads` | `tomcat_connections_current_connections` above the thread count | refused connections (k6 status 0) | SlowShop service |
| DB connection pool | `hikaricp_connections_active / hikaricp_connections_max` | `hikaricp_connections_pending` | `rate(hikaricp_connections_timeout_total[1m])` | SlowShop service |
| Database | `pg_stat_activity_count{state="active"}` vs `pg_settings_max_connections` | `pg_locks_count`, `pg_stat_activity_max_tx_duration` | `rate(pg_stat_database_deadlocks[1m])`, rollbacks | Database (Postgres) |
| Redis | `rate(redis_commands_processed_total[1m])` | `redis_blocked_clients` | `rate(redis_keyspace_misses_total[1m])` (a miss is not an error, a miss storm is a problem) | Redis |
| Load generator | k6 CPU share of the machine | `k6_dropped_iterations_total` | k6 status 0, `dial: i/o timeout` | Load generator health |

## How to use them in a load test

1. Start with RED on the service under test. Is duration or the error rate bad? When did it start?
2. Walk the resources with USE, in the order a request touches them: threads, pool, database, cache, CPU, memory.
3. The first resource that is **saturated** (something is queueing) is the bottleneck. A resource that is
   merely busy (high utilisation, no queue) is not.
4. Confirm with one trace and one profile before you say it out loud.

The common mistake: stopping at utilisation. "CPU is at 60 %, so it is fine" is how a full connection
pool goes unnoticed. Always look for the queue.
