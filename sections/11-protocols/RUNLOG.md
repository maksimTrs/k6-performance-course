# Section 11 run log

Real commands and the real tail of their output, on the build box
(k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64), go1.25.4, xk6 1.5.1, 2026-11-18).
Blank lines and live progress lines are removed; nothing else is edited.
Targets: the local servers in `servers/` (compose project a5-protolab on the box) and QuickPizza on :3333.

### Servers up

```text
$ cd sections/11-protocols/servers && docker compose -p a5-protolab ps --format '{{.Service}}  {{.Status}}  {{.Ports}}'
grpc-lab  Up 27 minutes  0.0.0.0:18210->18210/tcp, [::]:18210->18210/tcp
http-lab  Up 27 minutes  0.0.0.0:18201->18201/tcp, [::]:18201->18201/tcp
kafka  Up 27 minutes  0.0.0.0:18222->9092/tcp, [::]:18222->9092/tcp
postgres  Up 22 minutes  0.0.0.0:18221->5432/tcp, [::]:18221->5432/tcp
redis  Up 27 minutes  0.0.0.0:18220->6379/tcp, [::]:18220->6379/tcp
```

### 11.1 GraphQL

```text
$ cd sections/11-protocols/final && k6 run 01_graphql.js
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 01_graphql.js
        output: -
     scenarios: (100.00%) 1 scenario, 5 max VUs, 45s max duration (incl. graceful stop):
time="2026-11-18T19:26:02Z" level=info msg="invalid mutation -> HTTP 200, body: {\"errors\":[{\"message\":\"stars must be between 1 and 5\",\"locations\":[{\"line\":3,\"column\":5}],\"path\":[\"ratePizza\"]}],\"data\":null}" sourc
  █ THRESHOLDS 
    graphql_errors
    ✓ 'rate<0.01' rate=0.00%
    http_req_duration{name:PizzaList}
    ✓ 'p(95)<300' p(95)=3.01ms
  █ TOTAL RESULTS 
    checks_total.......: 225     14.896842/s
    checks_succeeded...: 100.00% 225 out of 225
    checks_failed......: 0.00%   0 out of 225
    ✓ list has pizzas
    ✓ detail is the pizza we asked for
    ✓ rating saved with our stars
    CUSTOM
    graphql_errors.................: 0.00% 0 out of 225
    HTTP
    http_req_duration..............: avg=1.73ms min=596.79µs med=1.34ms max=9.85ms p(90)=2.92ms p(95)=3.78ms
      { expected_response:true }...: avg=1.73ms min=596.79µs med=1.34ms max=9.85ms p(90)=2.92ms p(95)=3.78ms
      { name:PizzaList }...........: avg=1.8ms  min=596.79µs med=1.46ms max=9.85ms p(90)=2.61ms p(95)=3.01ms
    http_req_failed................: 0.00% 0 out of 226
    http_reqs......................: 226   14.96305/s
    EXECUTION
    iteration_duration.............: avg=1s     min=1s       med=1s     max=1.01s  p(90)=1s     p(95)=1.01s 
    iterations.....................: 75    4.965614/s
    vus............................: 5     min=5        max=5
    vus_max........................: 5     min=5        max=5
    NETWORK
    data_received..................: 97 kB 6.4 kB/s
    data_sent......................: 72 kB 4.8 kB/s
```

### 11.2 gRPC unary, proto file

```text
$ cd sections/11-protocols/final && k6 run 02_grpc_unary_reflection.js
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 02_grpc_unary_reflection.js
        output: -
     scenarios: (100.00%) 1 scenario, 5 max VUs, 45s max duration (incl. graceful stop):
time="2026-11-18T19:26:17Z" level=info msg="missing order -> is NotFound: true, message: order \"no-such-order\" not found" source=console
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    grpc_req_duration
    ✓ 'p(95)<200' p(95)=642.85µs
  █ TOTAL RESULTS 
    checks_total.......: 375     24.955058/s
    checks_succeeded...: 100.00% 375 out of 375
    checks_failed......: 0.00%   0 out of 375
    ✓ PlaceOrder: status OK
    ✓ PlaceOrder: got an id
    ✓ PlaceOrder: status is RECEIVED
    ✓ GetOrder: status OK
    ✓ GetOrder: same pizza back
    EXECUTION
    iteration_duration...: avg=1s       min=1s       med=1s       max=1s       p(90)=1s       p(95)=1s      
    iterations...........: 75    4.991012/s
    vus..................: 5     min=5      max=5
    vus_max..............: 5     min=5      max=5
    NETWORK
    data_received........: 18 kB 1.2 kB/s
    data_sent............: 16 kB 1.1 kB/s
    GRPC
    grpc_req_duration....: avg=367.19µs min=160.07µs med=359.07µs max=729.33µs p(90)=499.01µs p(95)=642.85µs
```

### 11.2 gRPC unary, reflection (no proto file)

```text
$ cd sections/11-protocols/final && k6 run -e USE_REFLECTION=true 02_grpc_unary_reflection.js | grep -E '✓|✗|missing order|grpc_req_duration|iterations\.'
time="2026-11-18T19:26:32Z" level=info msg="missing order -> is NotFound: true, message: order \"no-such-order\" not found" source=console
    ✓ 'rate>0.99' rate=100.00%
    grpc_req_duration
    ✓ 'p(95)<200' p(95)=710.4µs
    ✓ PlaceOrder: status OK
    ✓ PlaceOrder: got an id
    ✓ PlaceOrder: status is RECEIVED
    ✓ GetOrder: status OK
    ✓ GetOrder: same pizza back
    iterations...........: 75    4.988173/s
    grpc_req_duration....: avg=389.91µs min=182.16µs med=386.65µs max=1.15ms p(90)=579.33µs p(95)=710.4µs
```

### 11.3 gRPC streaming and error details

```text
$ cd sections/11-protocols/final && k6 run 03_grpc_streaming_errors.js
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 03_grpc_streaming_errors.js
        output: -
     scenarios: (100.00%) 1 scenario, 3 max VUs, 45s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate>0.99' rate=100.00%
    grpc_streams_msgs_received
    ✓ 'count>0' count=570
    order_time_to_delivered
    ✓ 'p(95)<800' p(95)=404ms
  █ TOTAL RESULTS 
    checks_total.......: 684     44.511783/s
    checks_succeeded...: 100.00% 684 out of 684
    checks_failed......: 0.00%   0 out of 684
    ✓ bad order: INVALID_ARGUMENT
    ✓ bad order: names both wrong fields
    ✓ big order: RESOURCE_EXHAUSTED
    ✓ big order: reason is KITCHEN_AT_CAPACITY
    ✓ big order: retry delay is given
    ✓ stream: ended on DELIVERED, step 5 of 5
    CUSTOM
    order_time_to_delivered......: avg=402.7ms  min=402ms    med=403ms    max=404ms    p(90)=403ms    p(95)=404ms   
    order_updates_received.......: 570   37.093153/s
    EXECUTION
    iteration_duration...........: avg=404.37ms min=403.4ms  med=404.16ms max=406.95ms p(90)=405.49ms p(95)=405.78ms
    iterations...................: 114   7.418631/s
    vus..........................: 3     min=3       max=3
    vus_max......................: 3     min=3       max=3
    NETWORK
    data_received................: 57 kB 3.7 kB/s
    data_sent....................: 54 kB 3.5 kB/s
    GRPC
    grpc_req_duration............: avg=100.93ms min=140.67µs med=324.37µs max=403.94ms p(90)=402.74ms p(95)=403ms   
    grpc_streams.................: 114   7.418631/s
    grpc_streams_msgs_received...: 570   37.093153/s
    grpc_streams_msgs_sent.......: 114   7.418631/s
```

### 11.4 WebSockets

```text
$ cd sections/11-protocols/final && k6 run 04_websockets.js
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 04_websockets.js
        output: -
     scenarios: (100.00%) 1 scenario, 3 max VUs, 10m30s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    ws_connecting
    ✓ 'p(95)<500' p(95)=759.61µs
    ws_echo_time
    ✓ 'p(95)<200' p(95)=750µs
  █ TOTAL RESULTS 
    checks_total.......: 6       1667.148287/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ my own message came back
    EXECUTION
    iteration_duration....: avg=1.69ms   min=1.15ms   med=1.71ms   max=2.16ms  p(90)=2.13ms   p(95)=2.15ms  
    iterations............: 6      1667.148287/s
    NETWORK
    data_received.........: 1.8 kB 500 kB/s
    data_sent.............: 1.5 kB 414 kB/s
    WEBSOCKET
    ws_connecting.........: avg=596.16µs min=401.77µs med=606.57µs max=764.1µs p(90)=755.13µs p(95)=759.61µs
    ws_echo_time..........: avg=166.66µs min=0s       med=0s       max=1ms     p(90)=500µs    p(95)=750µs   
    ws_msgs_received......: 12     3334.296575/s
    ws_msgs_sent..........: 12     3334.296575/s
    ws_session_duration...: avg=1.45ms   min=844.41µs med=1.43ms   max=2.03ms  p(90)=2.02ms   p(95)=2.03ms  
    ws_sessions...........: 6      1667.148287/s
```

### 11.5 chat load on QuickPizza /ws

```text
$ cd sections/11-protocols/final && k6 run 05_ws_chat_load.js
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 05_ws_chat_load.js
        output: -
     scenarios: (100.00%) 2 scenarios, 18 max VUs, 1m1s max duration (incl. graceful stop):
  █ THRESHOLDS 
    chat_delivery_time
    ✓ 'p(95)<250' p(95)=1ms
    chat_messages_delivered
    ✓ 'count>100' count=675
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 18      1.799381/s
    checks_succeeded...: 100.00% 18 out of 18
    checks_failed......: 0.00%   0 out of 18
    ✓ talker got a pong
    ✓ listener received messages
    CUSTOM
    chat_delivery_time........: avg=389.62µs min=0s       med=0s       max=2ms      p(90)=1ms     p(95)=1ms     
    chat_messages_delivered...: 675    67.476789/s
    chat_messages_sent........: 45     4.498453/s
    EXECUTION
    iteration_duration........: avg=9.66s    min=8s       med=10s      max=10s      p(90)=10s     p(95)=10s     
    iterations................: 18     1.799381/s
    vus.......................: 15     min=15       max=18
    vus_max...................: 18     min=18       max=18
    NETWORK
    data_received.............: 93 kB  9.3 kB/s
    data_sent.................: 8.0 kB 803 B/s
    WEBSOCKET
    ws_connecting.............: avg=893.78µs min=451.1µs  med=857.55µs max=1.42ms   p(90)=1.29ms  p(95)=1.36ms  
    ws_msgs_received..........: 1017   101.665028/s
    ws_msgs_sent..............: 66     6.59773/s
    ws_ping...................: avg=134.36µs min=115.41µs med=132.06µs max=155.61µs p(90)=150.9µs p(95)=153.26µs
    ws_session_duration.......: avg=9.66s    min=8s       med=10s      max=10s      p(90)=10s     p(95)=10s     
    ws_sessions...............: 18     1.799381/s
```

### 11.6 k6 deps (Redis + SQL)

```text
$ cd sections/11-protocols/final && k6 deps 06_redis_sql_kafka.js
Build Dependencies:
  k6: *
  k6/x/redis: *
  k6/x/sql: *
  k6/x/sql/driver/postgres: *
Imports:
  file:///home/ubuntu/k6c/a5/sections/11-protocols/final/06_redis_sql_kafka.js
  k6
  k6/metrics
  k6/x/redis
  k6/x/sql
  k6/x/sql/driver/postgres
Custom Build Required: yes
```

### 11.6 Redis and SQL, standard k6 with automatic extensions

```text
$ cd sections/11-protocols/final && k6 run 06_redis_sql_kafka.js
time="2026-11-18T19:26:58Z" level=info msg="Using cached k6 binary" artifact_id=e68800d16df82f60defeca4e427d329a509dff40 deps="map[k6:v2.4.0 k6/x/redis:v0.4.5 k6/x/sql:v1.2.4 k6/x/sql/driver/postgres:v0.3.3]" path=/home/ubuntu/.ca
         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 06_redis_sql_kafka.js
        output: -
     scenarios: (100.00%) 2 scenarios, 10 max VUs, 40s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    redis_op_time
    ✓ 'p(95)<20' p(95)=1ms
    sql_query_time{query:by_customer}
    ✓ 'p(95)<100' p(95)=2ms
    sql_query_time{query:by_id}
    ✓ 'p(95)<20' p(95)=1ms
  █ TOTAL RESULTS 
    checks_total.......: 802     80.17283/s
    checks_succeeded...: 100.00% 802 out of 802
    checks_failed......: 0.00%   0 out of 802
    ✓ redis: read back what we wrote
    ✓ redis: counter went up
    ✓ sql: one pizza by id
    ✓ sql: customer has orders
    CUSTOM
    redis_op_time.............: avg=345µs    min=0s       med=0s     max=2ms   p(90)=1ms    p(95)=1ms   
    sql_query_time............: avg=838.3µs  min=0s       med=1ms    max=6ms   p(90)=2ms    p(95)=2ms   
      { query:by_customer }...: avg=1.2ms    min=0s       med=1ms    max=2ms   p(90)=2ms    p(95)=2ms   
      { query:by_id }.........: avg=472.63µs min=0s       med=0s     max=6ms   p(90)=1ms    p(95)=1ms   
    EXECUTION
    iteration_duration........: avg=1.26ms   min=365.09µs med=1.32ms max=8.2ms p(90)=2.07ms p(95)=2.22ms
    iterations................: 401    40.086415/s
    vus.......................: 0      min=0       max=0 
    vus_max...................: 10     min=10      max=10
    NETWORK
    data_received.............: 7.0 kB 699 B/s
    data_sent.................: 26 kB  2.6 kB/s
```

### 11.6 Kafka with standard k6 fails

```text
$ cd sections/11-protocols/final && k6 run 06_kafka.js
time="2026-11-18T19:27:08Z" level=info msg="Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="k6;k6/x/kafka"
time="2026-11-18T19:27:08Z" level=error msg="Failed to provision a k6 binary with required dependencies. Please, make sure to report this issue by opening a bug report." error="invalid build parameters: unknown dependency : k6/x/k
time="2026-11-18T19:27:08Z" level=error msg="invalid build parameters: unknown dependency : k6/x/kafka"
```

### 11.6 Kafka with the custom binary

```text
$ cd sections/11-protocols/final && ./08_xk6/k6-custom run 06_kafka.js | grep -v -E 'kafka_(reader|writer)_(batch|wait|read_timeout|write_timeout|attempts|acks|async|queue|rebalance|retries|timeouts|lag|offset|dial|fetch|message_bytes)'
        script: 06_kafka.js
        output: -
     scenarios: (100.00%) 1 scenario, 2 max VUs, 40s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    kafka_writer_error_count
    ✓ 'count==0' count=0
  █ TOTAL RESULTS 
    checks_total.......: 80      6.478997/s
    checks_succeeded...: 100.00% 80 out of 80
    checks_failed......: 0.00%   0 out of 80
    ✓ kafka: got a batch back
    ✓ kafka: the event is an order
    CUSTOM
    kafka_reader_error_count...........: 0      0/s
    kafka_reader_message_count.........: 400    32.394985/s
    kafka_reader_read_seconds..........: avg=5.2ms    min=33.33µs med=44.88µs  max=103.14ms p(90)=62.64µs  p(95)=5.22ms  
    kafka_writer_error_count...........: 0      0/s
    kafka_writer_message_count.........: 400    32.394985/s
    kafka_writer_write_count...........: 400    32.394985/s
    kafka_writer_write_seconds.........: avg=27.48µs  min=18.87µs med=25.33µs  max=50.38µs  p(90)=36.28µs  p(95)=41.04µs 
    EXECUTION
    iteration_duration.................: avg=506.26ms min=500.5ms med=501.07ms max=604.73ms p(90)=501.55ms p(95)=507.18ms
    iterations.........................: 40     3.239499/s
    vus................................: 2      min=0       max=2  
    vus_max............................: 2      min=2       max=2  
    NETWORK
    data_received......................: 0 B    0 B/s
    data_sent..........................: 0 B    0 B/s
```

### 11.7 the registry

```text
$ cd sections/11-protocols/final && k6 x explore
time="2026-11-18T19:27:20Z" level=info msg="Automatic extension resolution is enabled. The current k6 binary doesn't satisfy all dependencies, it's required to provision a custom binary." deps="subcommand:explore"
time="2026-11-18T19:27:20Z" level=info msg="Using cached k6 binary" artifact_id=41efe7a8d2ef139184160e7a1e0d167103bf10c9 deps="map[k6:v2.4.0 subcommand:explore:v1.2.2]" path=/home/ubuntu/.cache/k6/builds/41efe7a8d2ef139184160e7a1e
MODULE                                      LATEST   TYPE  TIER  DESCRIPTION
github.com/grafana/xk6-dns                  v1.2.2   js    off   DNS resolution and lookups in your tests
github.com/grafana/xk6-faker                v0.5.5   js    off   Generate fake data in your tests
github.com/grafana/xk6-icmp                 v0.3.5   js    off   ICMP protocol support for k6
github.com/grafana/xk6-mqtt                 v0.3.4   js    off   MQTT protocol support for k6
github.com/grafana/xk6-redis                v0.4.5   js    off   Extension for Redis database
github.com/grafana/xk6-sql                  v1.2.4   js    off   Load-test SQL Servers
github.com/grafana/xk6-sql-driver-mysql     v0.4.3   js    off   xk6-sql driver extension for MySQL database support
github.com/grafana/xk6-sql-driver-postgres  v0.3.3   js    off   xk6-sql driver extension for Postgres database support
github.com/grafana/xk6-ssh                  v0.2.5   js    off   Use SSH connections in your tests
github.com/grafana/xk6-tcp                  v0.3.1   js    off   TCP protocol support for k6
github.com/grafana/mcp-k6                   v0.7.0   sub   off   An MCP server for k6 for AI agents
github.com/grafana/xk6-docs                 v0.0.12  sub   off   CLI k6 docs for AI agents and users
github.com/grafana/xk6-subcommand-agent     v0.2.1   sub   off   Bootstrap an AI-assisted k6 testing workflow in any...
github.com/grafana/xk6-subcommand-explore   v1.2.2   sub   off   Explore k6 extensions for Automatic Resolution
github.com/grafana/xk6-subcommand-openapi   v0.1.0   sub   off   Convert OpenAPI specs into k6 client libs
github.com/Dmitry-Fedotov-Dev/xk6-sip       v0.4.0   js    com   SIP/VoIP load and call-flow testing with scripted s...
github.com/grafana/xk6-kubernetes           v0.12.3  js    com   A k6 extension for interacting with Kubernetes clus...
github.com/phymbert/xk6-sse                 v0.2.0   js    com   Server Sent Event
```

### 11.7 k6 deps shows the pinned version

```text
$ cd sections/11-protocols/final && k6 deps 07_auto_extensions.js
Build Dependencies:
  k6: *
  k6/x/faker: >=0.4.0
Imports:
  file:///home/ubuntu/k6c/a5/sections/11-protocols/final/07_auto_extensions.js
  k6
  k6/http
  k6/x/faker
Custom Build Required: yes
```

### 11.7 run (the binary is already in the k6 cache; the very first run logs Downloading custom k6 binary instead of Using cached)

```text
$ cd sections/11-protocols/final && k6 run 07_auto_extensions.js
         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 
     execution: local
        script: 07_auto_extensions.js
        output: -
     scenarios: (100.00%) 1 scenario, 2 max VUs, 10m30s max duration (incl. graceful stop):
time="2026-11-18T19:29:07Z" level=info msg="a sample of fake data: Kali Leffler, Toledo" source=console
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 12      58.625597/s
    checks_succeeded...: 100.00% 12 out of 12
    checks_failed......: 0.00%   0 out of 12
    ✓ user created
    ✓ server kept the name
    HTTP
    http_req_duration..............: avg=63.84ms min=61.91ms med=63.16ms max=67.82ms p(90)=66.44ms p(95)=67.13ms
      { expected_response:true }...: avg=63.84ms min=61.91ms med=63.16ms max=67.82ms p(90)=66.44ms p(95)=67.13ms
    http_req_failed................: 0.00%  0 out of 6
    http_reqs......................: 6      29.312799/s
    EXECUTION
    iteration_duration.............: avg=66.7ms  min=62.05ms med=64.7ms  max=75.84ms p(90)=73.35ms p(95)=74.59ms
    iterations.....................: 6      29.312799/s
    NETWORK
    data_received..................: 1.0 kB 4.9 kB/s
    data_sent......................: 1.1 kB 5.5 kB/s
```

### 11.7 with automatic resolution off

```text
$ cd sections/11-protocols/final && K6_AUTO_EXTENSION_RESOLUTION=false k6 run 07_auto_extensions.js
time="2026-11-18T19:27:21Z" level=error msg="could not initialize '07_auto_extensions.js': could not load JS test 'file:///home/ubuntu/k6c/a5/sections/11-protocols/final/07_auto_extensions.js': unknown modules [\"k6/x/faker\"] wer
```

### 11.8 go and xk6

```text
$ cd sections/11-protocols/final/08_xk6 && go version && xk6 version
go version go1.25.4 linux/amd64
xk6 version 1.5.1
```

### 11.8 build with our own extension

```text
$ cd sections/11-protocols/final/08_xk6 && xk6 build v2.4.0 --with xk6-checksum=./checksum --output ./k6-custom
2026-11-18T19:27:21Z INF adding dependency xk6-checksum => ./checksum
2026-11-18T19:27:21Z INF Building k6
2026-11-18T19:27:22Z INF Build complete
2026-11-18T19:27:22Z INF Cleaning up work directory /tmp/k6foundry1600084353
2026-11-18T19:27:22Z INF Successful build platform=linux/amd64
2026-11-18T19:27:22Z INF added module=go.k6.io/k6/v2 version=v2.4.0
2026-11-18T19:27:22Z INF added module=xk6-checksum version=v0.0.0-00010101000000-000000000000
2026-11-18T19:27:22Z INF A new binary has been built based on k6 version=v2.4.0
```

### 11.8 the custom binary lists its extension

```text
$ cd sections/11-protocols/final/08_xk6 && ./k6-custom version
k6-custom v2.4.0 (go1.26.0, linux/amd64)
Extensions:
  xk6-checksum (devel), k6/x/checksum [js]
```

### 11.8 test with the custom binary

```text
$ cd sections/11-protocols/final/08_xk6 && ./k6-custom run 08_custom_binary_test.js
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 6       26.876858/s
    checks_succeeded...: 100.00% 6 out of 6
    checks_failed......: 0.00%   0 out of 6
    ✓ crc32 of "hello" is 3610a686
    ✓ pizza came back
    HTTP
    http_req_duration..............: avg=73.95ms min=41.15ms med=54.56ms max=126.16ms p(90)=111.84ms p(95)=119ms   
      { expected_response:true }...: avg=73.95ms min=41.15ms med=54.56ms max=126.16ms p(90)=111.84ms p(95)=119ms   
    http_req_failed................: 0.00%  0 out of 3
    http_reqs......................: 3      13.438429/s
    EXECUTION
    iteration_duration.............: avg=74.34ms min=41.35ms med=55.31ms max=126.37ms p(90)=112.16ms p(95)=119.26ms
    iterations.....................: 3      13.438429/s
    NETWORK
    data_received..................: 2.4 kB 11 kB/s
    data_sent......................: 738 B  3.3 kB/s
```

### 11.8 the same test with standard k6 fails

```text
$ cd sections/11-protocols/final/08_xk6 && k6 run 08_custom_binary_test.js
time="2026-11-18T19:27:23Z" level=error msg="Failed to provision a k6 binary with required dependencies. Please, make sure to report this issue by opening a bug report." error="invalid build parameters: unknown dependency : k6/x/c
time="2026-11-18T19:27:23Z" level=error msg="invalid build parameters: unknown dependency : k6/x/checksum"
```

### 11.8 a v1 extension path is NOT active in a v2 binary (xk6 warns, then the build fails)

```text
$ cd sections/11-protocols/final/08_xk6 && xk6 build v2.4.0 --with github.com/mostafa/xk6-kafka@latest --output ./k6-old; rm -f k6-old
2026-11-18T19:27:23Z INF adding dependency github.com/mostafa/xk6-kafka@latest
2026-11-18T19:27:23Z WRN conflicting k6 versions detected: building go.k6.io/k6/v2 but go.k6.io/k6 is also in the module graph; extensions depending on go.k6.io/k6 will not be active
2026-11-18T19:27:23Z INF Building k6
2026-11-18T19:27:24Z INF Cleaning up work directory /tmp/k6foundry1744726705
2026-11-18T19:27:24Z ERR compiling: executing go command: exit status 1
```

### 11.8 add Kafka (needs CGO)

```text
$ cd sections/11-protocols/final/08_xk6 && CGO_ENABLED=1 xk6 build v2.4.0 --with xk6-checksum=./checksum --with github.com/mostafa/xk6-kafka/v2@v2.2.0 --output ./k6-custom
2026-11-18T19:27:26Z INF Cleaning up work directory /tmp/k6foundry1108187752
2026-11-18T19:27:26Z INF Successful build platform=linux/amd64
2026-11-18T19:27:26Z INF added module=go.k6.io/k6/v2 version=v2.4.0
2026-11-18T19:27:26Z INF added module=xk6-checksum version=v0.0.0-00010101000000-000000000000
2026-11-18T19:27:26Z INF added module=github.com/mostafa/xk6-kafka/v2 version=v2.2.0
2026-11-18T19:27:26Z INF A new binary has been built based on k6 version=v2.4.0
```

### 11.8 two extensions

```text
$ cd sections/11-protocols/final/08_xk6 && ./k6-custom version
k6-custom v2.4.0 (go1.26.0, linux/amd64)
Extensions:
  github.com/mostafa/xk6-kafka/v2 v2.2.0, k6/x/kafka [js]
  xk6-checksum (devel), k6/x/checksum [js]
```

### 11.8 the Docker build (no Go on the machine)

```text
$ cd sections/11-protocols/final/08_xk6 && docker run --rm -u "$(id -u):$(id -g)" -v "${PWD}:/xk6" -e CGO_ENABLED=1 grafana/xk6 build v2.4.0 --with github.com/mostafa/xk6-kafka/v2@v2.2.0 --output ./k6-docker && ./k6-docker version; rm -f k6-docker
2026-11-18T19:28:22Z INF added module=go.k6.io/k6/v2 version=v2.4.0
2026-11-18T19:28:22Z INF added module=github.com/mostafa/xk6-kafka/v2 version=v2.2.0
2026-11-18T19:28:22Z INF A new binary has been built based on k6 version=v2.4.0
k6-docker v2.4.0 (go1.27.3, linux/amd64)
Extensions:
  github.com/mostafa/xk6-kafka/v2 v2.2.0, k6/x/kafka [js]
```

### 11.9 HMAC signed requests

```text
$ cd sections/11-protocols/final && k6 run 09_crypto_hmac.js
     execution: local
        script: 09_crypto_hmac.js
        output: -
     scenarios: (100.00%) 1 scenario, 3 max VUs, 40s max duration (incl. graceful stop):
time="2026-11-18T19:28:34Z" level=info msg="tampered -> 401 {\"error\":\"bad_signature\",\"hint\":\"sign METHOD\\\\nPATH\\\\nTIMESTAMP\\\\nSHA256_HEX(BODY) with HMAC-SHA256, hex\"}" source=console
time="2026-11-18T19:28:34Z" level=info msg="stale    -> 401 {\"error\":\"stale_timestamp\",\"hint\":\"x-timestamp must be unix seconds, within 60 s of now\"}" source=console
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    http_req_failed{signed:yes}
    ✓ 'rate==0' rate=0.00%
  █ TOTAL RESULTS 
    checks_total.......: 92      9.172416/s
    checks_succeeded...: 100.00% 92 out of 92
    checks_failed......: 0.00%   0 out of 92
    ✓ both ways give the same signature
    ✓ k6/crypto signature accepted
    ✓ WebCrypto signature accepted
    ✓ changed body is rejected (401)
    ✓ old timestamp is rejected (401)
    HTTP
    http_req_duration..............: avg=688.08µs min=123.17µs med=668.74µs max=1.85ms p(90)=1.15ms p(95)=1.26ms
      { expected_response:true }...: avg=678.48µs min=123.17µs med=658.17µs max=1.85ms p(90)=1.13ms p(95)=1.26ms
    http_req_failed................: 3.22% 2 out of 62
      { signed:yes }...............: 0.00% 0 out of 60
    http_reqs......................: 62    6.181411/s
    EXECUTION
    iteration_duration.............: avg=1s       min=1s       med=1s       max=1s     p(90)=1s     p(95)=1s    
    iterations.....................: 30    2.991005/s
    vus............................: 3     min=3       max=3
    vus_max........................: 3     min=3       max=3
    NETWORK
    data_received..................: 15 kB 1.5 kB/s
    data_sent......................: 19 kB 1.8 kB/s
```

### 11.9 Ed25519 (companion)

```text
$ cd sections/11-protocols/final && k6 run 09_ed25519.js
        output: -
     scenarios: (100.00%) 1 scenario, 2 max VUs, 10m30s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
  █ TOTAL RESULTS 
    checks_total.......: 12      1933.306718/s
    checks_succeeded...: 100.00% 12 out of 12
    checks_failed......: 0.00%   0 out of 12
    ✓ public key registered
    ✓ Ed25519 signature accepted
    HTTP
    http_req_duration..............: avg=501.46µs min=227.12µs med=490.07µs max=842.78µs p(90)=726.45µs p(95)=783.47µs
      { expected_response:true }...: avg=501.46µs min=227.12µs med=490.07µs max=842.78µs p(90)=726.45µs p(95)=783.47µs
    http_req_failed................: 0.00%  0 out of 12
    http_reqs......................: 12     1933.306718/s
    EXECUTION
    iteration_duration.............: avg=1.98ms   min=1.04ms   med=1.43ms   max=3.7ms    p(90)=3.4ms    p(95)=3.55ms  
    iterations.....................: 6      966.653359/s
    NETWORK
    data_received..................: 2.5 kB 404 kB/s
    data_sent......................: 3.6 kB 574 kB/s
```

## Practice solution

### gRPC client streaming

```text
$ cd sections/11-protocols/assignments/solution && k6 run upload_ratings.js
        output: -
     scenarios: (100.00%) 1 scenario, 3 max VUs, 40s max duration (incl. graceful stop):
  █ THRESHOLDS 
    checks
    ✓ 'rate==1' rate=100.00%
    ratings_upload_time
    ✓ 'p(95)<200' p(95)=1ms
  █ TOTAL RESULTS 
    checks_total.......: 102     10.196802/s
    checks_succeeded...: 100.00% 102 out of 102
    checks_failed......: 0.00%   0 out of 102
    ✓ summary: 5 ratings counted
    ✓ summary: average is 3
    ✓ bad rating: stream failed with INVALID_ARGUMENT
    ✓ bad rating: details name the field "stars"
    CUSTOM
    ratings_upload_time..........: avg=600µs    min=0s       med=1ms      max=1ms      p(90)=1ms      p(95)=1ms     
    EXECUTION
    iteration_duration...........: avg=783.3µs  min=431.77µs med=727.56µs max=1.88ms   p(90)=944.63µs p(95)=1.34ms  
    iterations...................: 50     4.998432/s
    vus..........................: 0      min=0      max=0
    vus_max......................: 3      min=3      max=3
    NETWORK
    data_received................: 5.2 kB 515 B/s
    data_sent....................: 11 kB  1.1 kB/s
    GRPC
    grpc_req_duration............: avg=572.05µs min=317.28µs med=560.05µs max=904.15µs p(90)=725.18µs p(95)=799.04µs
    grpc_streams.................: 51     5.098401/s
    grpc_streams_msgs_received...: 50     4.998432/s
    grpc_streams_msgs_sent.......: 251    25.09213/s
```


## Added by lane 7 (lane box i-0xxxxxxxxxxxxxxxx, k6 v2.4.0, 2026-11-19)

### Beyond REST tour (new first lesson of the section)

```text
$ cd sections/11-protocols/final && k6 run -q 00_beyond_rest.js
time="2026-11-19T00:09:41Z" level=info msg="REST      HTTP/1.1 GET /api/ingredients/topping -> 200, 2282 bytes, fields of one item: ID, name, caloriesPerSlice, vegetarian" source=console
time="2026-11-19T00:09:41Z" level=info msg="GraphQL   POST /graphql, names only -> 200, 282 bytes; every field -> 200, 1266 bytes" source=console
time="2026-11-19T00:09:41Z" level=info msg="gRPC      tracker.v1.Tracker/PlaceOrder -> status OK, message: {\"quantity\":1,\"status\":\"RECEIVED\",\"id\":\"ord-2\",\"customer\":\"tour\",\"pizza\":\"Margherita\"}" source=console
time="2026-11-19T00:09:41Z" level=info msg="WebSocket ws://localhost:3333/ws -> the server pushed our message back to us after 1 ms: {\"ws_visitor_id\":\"tour\",\"msg\":\"hello\"}" source=console
    http_req_failed................: 0.00%  0 out of 3
    http_reqs......................: 3      167.694597/s
    iterations.....................: 1      55.898199/s
    grpc_req_duration..............: avg=265.79µs min=265.79µs med=265.79µs max=265.79µs p(90)=265.79µs p(95)=265.79µs
    ws_connecting..................: avg=564.56µs min=564.56µs med=564.56µs max=564.56µs p(90)=564.56µs p(95)=564.56µs
    ws_sessions....................: 1      55.898199/s
exit code: 0
```
