# Section 11: Other protocols

Lesson files are in `final/`; `start/` is generated (`python tools/make_starter.py sections/11-protocols`).
Start the local servers first: `make up` in `sections/11-protocols` (ports 18201, 18210, 18220, 18221, 18222; see `servers/README.md`).
The WebSocket lessons use QuickPizza's real endpoint, `ws://localhost:3333/ws`.
All commands run inside `sections/11-protocols/final`.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| new 12.1 | Beyond REST: why GraphQL, gRPC and WebSockets exist | theory + demo | `00_beyond_rest.js` | `k6 run -q --summary-mode=disabled 00_beyond_rest.js` | One call of each kind: REST (status, bytes, the fields the server chose), GraphQL (same URL, names only vs every field: two sizes), gRPC PlaceOrder by reflection (status OK, the decoded message), WebSocket (QuickPizza pushes our own message back). Opened from final/, not typed. |
| 11.1 | GraphQL over HTTP | code | `01_graphql.js` | `k6 run 01_graphql.js` | Three operations (PizzaList, PizzaDetail, RatePizza) as separate lines thanks to the `name` tag; the custom `graphql_errors` rate at 0 % with its threshold; then the teardown line `invalid mutation -> HTTP 200, body: {"errors":[...` which is the trap of the lesson. |
| 11.2 | gRPC: unary calls, reflection, proto files | code | `02_grpc_unary_reflection.js` | `k6 run 02_grpc_unary_reflection.js`; `k6 run -e USE_REFLECTION=true 02_grpc_unary_reflection.js` | Five green checks, `grpc_req_duration` in the summary (no `http_req_duration`). Same result with reflection and no proto file. Teardown prints the NotFound status and message of a missing order. |
| 11.3 | gRPC streaming and reading error details | code | `03_grpc_streaming_errors.js` | `k6 run 03_grpc_streaming_errors.js` | Checks that read `response.error.details` (BadRequest field names, ErrorInfo reason, RetryInfo delay); the stream metrics `grpc_streams`, `grpc_streams_msgs_received` (5 per stream); the custom `order_time_to_delivered` at about 400 ms. |
| 11.4 | WebSockets: connect, send, assert | code | `04_websockets.js` | `k6 run 04_websockets.js` | 6 sessions, `my own message came back` 6 of 6, the built-in `ws_connecting`, `ws_sessions`, `ws_msgs_sent/received` and the custom `ws_echo_time`. |
| 11.5 | A chat-style load test on the QuickPizza `ws` service | code | `05_ws_chat_load.js` | `k6 run 05_ws_chat_load.js` | Two scenarios side by side (15 listeners, 3 talkers) for 10 s. 45 messages sent, 675 delivered (45 x 15): the fan-out. `chat_delivery_time` p95 about 1 ms, `ws_ping` in the summary. |
| 11.6 | Redis, SQL and Kafka through extensions | code | `06_redis_sql_kafka.js` (+ second file `06_kafka.js`) | `k6 deps 06_redis_sql_kafka.js`; `k6 run 06_redis_sql_kafka.js`; `./08_xk6/k6-custom run 06_kafka.js`; `k6 run 06_kafka.js` (fails) | `k6 deps` says "Custom Build Required: yes" and k6 fetches the binary by itself. Redis and SQL at 20 operations/s each; the tagged `sql_query_time{query:by_id}` next to `{query:by_customer}` (no index). Kafka: 400 messages produced and consumed with the custom binary; with standard k6 the error `unknown dependency : k6/x/kafka`. |
| 11.7 | Automatic extension loading: `k6/x/...` with no build | code | `07_auto_extensions.js` | `k6 x explore`; `k6 deps 07_auto_extensions.js`; `k6 run 07_auto_extensions.js`; `K6_AUTO_EXTENSION_RESOLUTION=false k6 run 07_auto_extensions.js` | The registry table; `k6/x/faker: >=0.4.0` from the pragma; on the first run the log lines "Downloading custom k6 binary" then "Custom k6 binary ready"; 6 users created from fake data; with resolution off, the "unknown modules" error. |
| 11.8 | Building a custom binary with xk6 (Go install on camera) | install | `08_custom_binary.install.md` (+ `08_xk6/checksum/checksum.go`, `08_xk6/08_custom_binary_test.js`) | the commands in the install file, inside `final/08_xk6` | Go and xk6 install; a 14 s build; `./k6-custom version` listing `k6/x/checksum` and `k6/x/kafka`; the checksum test passes with the custom binary and fails with standard k6; the Docker build as the no-Go alternative. |
| 11.9 | Crypto, HMAC and signed requests | code | `09_crypto_hmac.js` (+ companion `09_ed25519.js`) | `k6 run 09_crypto_hmac.js`; `k6 run 09_ed25519.js` | The same HMAC signature from `k6/crypto` and from WebCrypto, both accepted (201); teardown prints the two 401 answers for a changed body and an old timestamp. Companion: an Ed25519 key pair made in the script, public key registered, signed request accepted. |

Supporting, not typed: `servers/` (docker compose + two small servers + seed SQL), `Makefile` (`make up`, `make down`, `make k6-custom`).

## Quiz and practice

`assignments/brief.md`: 15 quiz questions with answers, and one practice task (gRPC client streaming).
Solution `assignments/solution/upload_ratings.js`, run on the box, all checks pass.
