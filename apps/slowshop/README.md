# SlowShop

A small online shop API that is slow on purpose. It has nine performance faults built in. Each one is a
switch you flip at runtime, with no restart. You run a load test, see the damage, find the cause, switch the
fault off and test again.

Java 21, Spring Boot 3.5, Postgres 16, Redis 7. It is a training target: there is no login on `/admin`, so
never put it on a public network.

## Run it

You need Docker with Compose. Nothing else.

```bash
cd apps/slowshop
docker compose -p slowshop up -d --build     # first build takes a few minutes (Maven downloads)
curl http://localhost:8081/health             # {"status":"ok"}
```

The first start creates the tables and seeds the data (about 5 seconds). Open http://localhost:8081 for the
shop, http://localhost:8081/admin.html for the fault switches, and http://localhost:8081/swagger-ui.html for
the API.

| Command | What it does |
|---|---|
| `docker compose -p slowshop up -d --build` | Start app, Postgres, Redis and the supplier stub |
| `docker compose -p slowshop down` | Stop. The database is kept |
| `docker compose -p slowshop down -v` | Stop and delete the database |
| `docker compose -p slowshop restart app` | Restart only the app. Every fault is off again |
| `curl -X POST localhost:8081/admin/reset` | Reseed the data and clear every fault (about 5 s, no restart) |
| `./slowshop.sh` | Shows the short forms: `up`, `up-telemetry`, `down`, `wipe`, `reset`, `faults`, `on <fault>`, `off <fault>`, `logs`, `psql` |

### Ports

| What | Port | Notes |
|---|---|---|
| SlowShop API and web pages | 8081 | Prometheus metrics at `/actuator/prometheus` |
| Supplier stub | 8082 | The downstream service SlowShop calls |
| Postgres | 5433 | database, user and password are all `slowshop` |
| Redis | 6380 | no password |

### Settings

Copy `.env.example` to `.env` to change anything. All values have safe defaults.

| Variable | Default | Meaning |
|---|---|---|
| `OTEL_ENABLED` | `false` | Attach the OpenTelemetry Java agent (traces, metrics, logs over OTLP) |
| `PYROSCOPE_ENABLED` | `false` | Attach the Pyroscope Java agent (CPU, allocation and lock profiles) |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://host.docker.internal:4317` | Where the OTel agent sends data |
| `PYROSCOPE_SERVER_ADDRESS` | `http://host.docker.internal:4040` | Where the Pyroscope agent sends profiles |
| `SLOWSHOP_CPUS` | `4` | CPU limit of the app container |
| `SLOWSHOP_HEAP` | `512m` | Java heap (fixed size) |
| `LEAK_BYTES` | `16384` | Bytes the `memory_leak` fault keeps per request |
| `LEAK_CAP_PERCENT` | `100` | `100`: the leak grows until the JVM is out of memory, exits and Docker restarts it. Lower (say `80`): the leak stops at that share of the heap and the app never dies |
| `RATE_LIMIT_RPS` | `50` | Limit used by the `rate_limit` fault |
| `SEED_PRODUCTS` / `SEED_USERS` / `SEED_ORDERS` | 10000 / 50000 / 200000 | Seed sizes |

## The API

Base URL `http://localhost:8081`. JSON in, JSON out. The full description is in [`openapi.yaml`](openapi.yaml)
and live at `/v3/api-docs`.

```
POST   /api/users                          {email,password,name}   201 {id,email,name}     409 if the email exists
POST   /api/auth/login                     {email,password}        200 {token}             401 if wrong
GET    /api/products?page=&size=&category=&q=                      200 {items,page,size,total}
GET    /api/products/{id}                                          200 product with description and reviews[]
GET    /api/products/{id}/recommendations                          200 [product]   (calls the supplier stub)
POST   /api/products/{id}/reviews          {rating,text}   auth    201 review
POST   /api/cart/items                     {productId,qty} auth    201 cart
GET    /api/cart                                           auth    200 {items,total}
DELETE /api/cart/items/{productId}                         auth    204
POST   /api/orders                         {}              auth    201 {id,status,total}   400 if the cart is empty
GET    /api/orders/{id}                                    auth    200 order with items
GET    /api/orders?page=                                   auth    200 {items,page,size,total}
GET    /api/reports/top-products?days=&fresh=                      200 {days,generatedAt,items}
GET    /health                                                     200 {"status":"ok"}
GET    /admin/faults                                               200 {"n_plus_one":false,...}
GET    /admin/faults/info                                          200 {"n_plus_one":"what it does",...}
PUT    /admin/faults/{name}                {enabled:true|false}    200 {name,enabled,faults}   404 unknown name
POST   /admin/reset                                                200 {status,seeded,faults}
```

Things to know before you script against it:

- **Auth** is `Authorization: Bearer <token>`. A token lasts 24 hours. Without it, `auth` routes answer 401.
- **Pages start at 1.** `page=0` is treated as page 1. `size` defaults to 20 and is capped at 100. Order pages
  hold 20 orders.
- **Product items** carry `id, name, price, category, stock` plus `rating` and `reviewCount`.
  Categories: `home office outdoor kitchen audio fashion travel gadgets`.
- **`qty`** is optional (default 1), from 1 to 99.
- **Errors** look like `{"status":404,"error":"product not found"}`.
- **The report is cached** in Redis for 60 seconds per `days` value. The response header `X-Cache` says `HIT`
  or `MISS`. A miss runs the heavy query (about 150-250 ms alone, much more under concurrency). Add
  `fresh=true` to skip the cache every time.
- **Stock** starts above 100,000 per product, so a load test does not run out. If it ever does, checkout
  answers 409. `POST /admin/reset` puts the stock back.

### Seeded data

Every start from an empty database, and every reset, loads the same data:

| Table | Rows | Notes |
|---|---|---|
| `users` | 50,000 | `user1@example.test` to `user50000@example.test`, password `Passw0rd!` |
| `products` | 10,000 | ids 1 to 10000, 8 categories, prices 5 to 500 |
| `reviews` | 30,000 | about 3 per product |
| `orders` | 200,000 | spread over the last 365 days, about 4 per user |
| `order_items` | 400,000 | 2 per order |

Users you create through the API get ids above 50000 and are deleted by a reset.

## The faults

All faults are off after a start, a restart or a reset. Switch one:

```bash
curl -X PUT localhost:8081/admin/faults/n_plus_one -H 'Content-Type: application/json' -d '{"enabled":true}'
curl localhost:8081/admin/faults
```

| Name | What changes | Where you feel it |
|---|---|---|
| `n_plus_one` | The product list runs one extra reviews query for every row on the page | `GET /api/products` |
| `missing_index` | `DROP INDEX idx_orders_user_id`. Switching it off creates the index again | `GET /api/orders` |
| `small_pool` | The live Hikari pool shrinks from 20 connections to 3 | everything that uses the database, as soon as a few slow queries run |
| `thread_starve` | The product page waits for a 2-thread executor whose tasks sleep 100 ms | `GET /api/products/{id}` |
| `memory_leak` | Every `/api` request adds 16 KB to a static list. Switching it off empties the list. If the heap fills first, the JVM exits and Docker restarts it | heap size first, then a crash and about 10 s of errors |
| `slow_supplier` | The supplier stub answers in 2-3 s and the HTTP client has no timeout | `GET /api/products/{id}/recommendations` |
| `cache_stampede` | The report cache expires every second and no lock protects the recompute | `GET /api/reports/top-products` |
| `lock_contention` | Checkout updates stock inside one global `synchronized` block and holds it 40 ms | `POST /api/orders` |
| `rate_limit` | Every `/api` request above 50 per second gets 429 with `Retry-After: 1` | all `/api` routes |

Measured effect of each fault, and how to see it in metrics, traces, profiles and the database:
[`FAULTS.md`](FAULTS.md).

`/admin`, `/health` and `/actuator` are never rate limited and never leak.

## How it is built

```
            browser / k6
                 |
        +--------v---------+        +-----------------+
        |  SlowShop :8081  |------->| supplier :8082  |   plain JDK HTTP server, one Java file
        |  Spring Boot     |  HTTP  | (stub)          |
        +---+----------+---+        +-----------------+
            |          |
     JDBC   |          |  Lettuce
   (Hikari) |          |
      +-----v---+   +--v------+
      | Postgres|   |  Redis  |   carts (hash per user) and the report cache
      |  :5433  |   |  :6380  |
      +---------+   +---------+
```

- `src/main/java/com/slowshop/fault/` holds the fault switches. `Fault` is the list of names, `FaultRegistry`
  keeps the on/off state in memory, `FaultEffects` does the one-off work when a switch flips (drop the index,
  resize the pool, tell the supplier to be slow).
- Each fault lives next to the code it damages, behind `if (faults.on(Fault.X))`, with a comment that starts
  with `FAULT`. Search for `FAULT ` to find all nine.
- SQL is plain `JdbcTemplate`, so the query you see in a trace is the query in the source.
- `seed/Seeder` creates the schema and generates the data inside Postgres with `generate_series`.
- `web/` holds the two servlet filters (rate limit, leak) and the JSON error handler.
- `src/main/resources/static/` is the shop front end: plain HTML and JavaScript, no build step. Elements
  have stable ids and `data-testid` attributes for browser tests.
- `supplier/SupplierStub.java` is the downstream service. It uses virtual threads, so it never becomes the
  bottleneck itself.

### Telemetry

The image contains the OpenTelemetry Java agent and the Pyroscope Java agent. `docker/entrypoint.sh` adds
`-javaagent` only when `OTEL_ENABLED=true` or `PYROSCOPE_ENABLED=true`. No application code changes.

```bash
OTEL_ENABLED=true PYROSCOPE_ENABLED=true docker compose -p slowshop up -d
```

- Service names: `slowshop` and `supplier`. Traces cross from one to the other.
- OTLP goes to port 4317 on your machine (gRPC). If nothing listens there, the agent logs a warning now and
  then and the app keeps working.
- Log lines carry `trace_id` and `span_id` when the OTel agent is attached.
- Without any agent you still have Prometheus metrics at `/actuator/prometheus`: `http_server_requests_seconds`
  (histogram), `hikaricp_connections_*`, `jvm_*`, `tomcat_threads_*`, and the app's own
  `slowshop_fault_enabled{fault=...}`, `slowshop_leak_bytes`, `slowshop_rate_limited_total` and
  `slowshop_report_cache_total{result=hit|miss}`.
- `/actuator/threaddump` and `/actuator/heapdump` are open too.

### The database

```bash
./slowshop.sh psql
# or from your machine:
psql postgresql://slowshop:slowshop@localhost:5433/slowshop
```

`pg_stat_statements` is on, so this shows the most expensive queries:

```sql
SELECT calls, round(total_exec_time) AS total_ms, round(mean_exec_time::numeric, 2) AS mean_ms, left(query, 90)
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;
```

Parallel query is off (`max_parallel_workers_per_gather=0`), so one query uses one core and timings are
easier to explain.

## Tests

```bash
mvn test          # needs Java 21, Maven and a running Docker (Testcontainers starts Postgres and Redis)
```

19 tests: unit tests for the fault registry, the token service and the rate limiter, and an integration test
that starts the whole app against a real Postgres and Redis and walks through register, login, cart,
checkout, the fault switches and reset.

## Run without Docker for the app

```bash
docker compose -p slowshop up -d postgres redis supplier
mvn spring-boot:run        # uses localhost:5433, localhost:6380 and localhost:8082 by default
```

## Proving the faults

```bash
./perf/measure_faults.sh                 # every fault off and on, 20 virtual users, 20 s each
./perf/measure_faults.sh missing_index   # just one
k6 run perf/browser_smoke.js             # the HTML shop, driven by a real browser
```
